import { SPARKLE, stamp } from './art.js'
import { t } from './i18n.js'

// Presents an event gives, once a year, kept in the store as a list, oldest first, each
// { event } and, while it opens, opening: the token of the session opening it, so no other
// session opens it too. It waits wrapped, in its event's colors, until you open it, and
// what's inside is drawn only then, from its event's gifts in events.js.

// How long it shakes before the lid flies off, how long it takes in all, and how long what
// was inside shows after
const SHAKE_TICKS = 24
export const OPEN_TICKS = 40
export const OPENED_TICKS = 100

// A Mystery box a friend's code brought waits as a present of its own
export const MYSTERY = 'Mystery'

export const presentsOf = (saved) => (Array.isArray(saved) ? saved.filter((p) => p && typeof p === 'object' && typeof p.event === 'string') : [])
export const presentName = (present) => (present.event === 'Birthday' ? t('Birthday present') : present.event === MYSTERY ? t('Mystery box') : t('{event} present', { event: present.event }))

// o outline, b box, r ribbon, k bow, h shine
const WRAPS = {
  Halloween: { o: 0x6b3407, b: 0xf28c28, r: 0x2b2233, k: 0x7e3fb2, h: 0xffd8a8 },
  Winter: { o: 0x6d1414, b: 0xc62828, r: 0x2e7d32, k: 0x43a047, h: 0xffcdd2 },
  'New Year': { o: 0x141a4a, b: 0x283593, r: 0xffc83d, k: 0xffe082, h: 0x9fa8da },
  "Valentine's Day": { o: 0x8c2a52, b: 0xf48fb1, r: 0xd81b60, k: 0xec407a, h: 0xfce4ec },
  'Pokémon Day': { o: 0x5d1010, b: 0xe53935, r: 0xf5f5f5, k: 0xffffff, h: 0xffcdd2 },
  'April Fools': { o: 0x33691e, b: 0x8bc34a, r: 0xffeb3b, k: 0x9c27b0, h: 0xdcedc8 },
  Birthday: { o: 0x0d3c61, b: 0x42a5f5, r: 0xffeb3b, k: 0xffca28, h: 0xbbdefb },
  'Fat Thursday': { o: 0x5a2e0e, b: 0xd8963e, r: 0xfff4e0, k: 0xf08a2a, h: 0xf2c48a },
  'Dyngus Day': { o: 0x01579b, b: 0x4fc3f7, r: 0xffffff, k: 0x0288d1, h: 0xb3e5fc },
  "Children's Day": { o: 0x8a5a00, b: 0xffca28, r: 0xe53935, k: 0x43a047, h: 0xfff59d },
  "Programmers' Day": { o: 0x0b2a12, b: 0x1b5e20, r: 0x5ee08a, k: 0x8ef0a8, h: 0x66bb6a },
  [MYSTERY]: { o: 0x2e1f47, b: 0x7e57c2, r: 0xffd54f, k: 0xffca28, h: 0xd1c4e9 },
}
const WRAP = WRAPS.Birthday
export const presentColors = (present) => WRAPS[present.event] ?? WRAP

// The present in the scene, beside the Egg or the mon
export const PRESENT = ['.k.k...', 'kkrkk..', 'ooooooo', 'ohbrbbo', 'ooooooo', 'obbrbbo', 'obbrbbo', 'ooooooo']

// A wobble of a pixel now and then while it waits, and a shake as it opens
export function presentShake(opening, tick) {
  if (opening) return Math.floor(tick / 2) % 2 === 0 ? -1 : 1
  const beat = tick % 90
  return beat === 0 || beat === 2 ? -1 : beat === 1 || beat === 3 ? 1 : 0
}

// The big present the desktop's row draws: its bow and lid, which fly off as it opens, and
// its box
const BOW = ['....kk..kk....', '...k..kk..k...', '....kkrrkk....']
const LID = ['oooooooooooooo', 'ohbbbbrrbbbbbo', 'obbbbbrrbbbbbo', 'oooooooooooooo']
const BODY = ['.obbbbrrbbbbo.', '.ohbbbrrbbbbo.', '.obbbbrrbbbbo.', '.obbbbrrbbbbo.', '.obbbbrrbbbbo.', '.obbbbrrbbbbo.', '.obbbbrrbbbbo.', '.oooooooooooo.']
const SPARK = ['.s.', 'sws', '.s.']
const SPARKS = [[-5, -3], [12, -4], [3, -7], [8, -6], [-3, 1], [14, 0], [5, -10]]

// The row's picture, ROW_WIDTH by ROW_HEIGHT pixels as egg.js has them, as stamps: the present
// waiting, wobbling now and then; as it opens, shaking, then its lid flying up with sparks
// out of the box; and once open, the box with sparks twinkling over it
export function presentRowStamps(present, { opening, opened, tick, width, height }) {
  const colors = presentColors(present)
  const x = Math.floor((width - LID[0].length) / 2)
  const top = height - BOW.length - LID.length - BODY.length
  const body = top + BOW.length + LID.length
  if (opened) {
    const k = Math.floor(tick / 6) % SPARKS.length
    const [dx, dy] = SPARKS[k]
    return [stamp(x, body, BODY, colors), stamp(x + dx, Math.max(0, body + dy), SPARK, SPARKLE)]
  }
  if (!opening) {
    const dx = presentShake(null, tick)
    return [stamp(x + dx, top, [...BOW, ...LID, ...BODY], colors)]
  }
  const age = tick - opening.start
  if (age < SHAKE_TICKS) return [stamp(x + presentShake(opening, tick), top, [...BOW, ...LID, ...BODY], colors)]
  const lift = Math.min(top + BOW.length, (age - SHAKE_TICKS) * 2)
  const sparks = SPARKS.slice(0, Math.min(SPARKS.length, age - SHAKE_TICKS)).map(([dx, dy]) => stamp(x + 5 + dx, Math.max(0, body + dy), SPARK, SPARKLE))
  return [stamp(x, top - lift, [...BOW, ...LID], colors), stamp(x, body, BODY, colors), ...sparks]
}
