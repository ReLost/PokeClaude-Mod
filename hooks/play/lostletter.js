// The postman's lost letter: once a month he drops one somewhere along your journey, the Journal
// telling where, and a couple of days later your mon finds it, the Journal keeping what it says.
// Each answered turn counts toward it under lostLetter as { month, turns, lostAt, place, found },
// the turn lostTurn names losing it, by one session. Cozy mode sets it aside.

import { KANTO_ROUTES, placeWords } from '../routes.js'
import { nameOf } from '../records.js'
import { hashBy } from '../periods.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { note } from './journaling.js'
import { claimed } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { LOST_LETTER_CLAIM_KEY, LOST_LETTER_KEY } from '../storekeys.js'

// What a lost letter may say, and who wrote it
export const LOST_LETTERS = [
  'Dear Mom, the Magikarp I bought turned out to be a great investment. It splashes beautifully. Please send money. — Your son',
  "To whoever has my Slowpoke: it wandered off last Tuesday. Or maybe Wednesday. It's hard to tell with Slowpoke. — A neighbor",
  'Dear Professor Oak, my Psyduck has had a headache for three weeks now. Is that normal? — A worried trainer',
  'Note to self: the Snorlax on Route 12 is still asleep. Bring a flute. Or a pillow. — Officer Jenny',
  'Dear diary, today my Ditto pretended to be my Pidgey. I fed it twice. — Youngster Joey',
]
// The days from losing it to finding it
const FOUND_AFTER_DAYS = 2
const DAY_MS = 24 * 60 * 60 * 1000

const SEED = 17
const hashOf = (month) => hashBy(month, SEED)
// The answered turn of the month it's lost on: the 25th to the 44th
export const lostTurn = (month) => 25 + (hashOf(month) % 20)
export const letterOfMonth = (month) => LOST_LETTERS[hashOf(month) % LOST_LETTERS.length]

export async function lostLetter($) {
  if (S.cozy || S.choosing || !isOpen('journal')) return
  const today = dayKey(S.nowMs)
  const month = today.slice(0, 7)
  const saved = await $.store.get(LOST_LETTER_KEY)
  // Lost a couple of days ago and not found yet: the mon on show finds it
  if (saved?.lostAt && !saved.found && Date.parse(today) - Date.parse(saved.lostAt) >= FOUND_AFTER_DAYS * DAY_MS) {
    if (!(await claimed($, LOST_LETTER_CLAIM_KEY))) return
    // Read again under the claim, as a session that claimed a moment before may have found it
    if ((await $.store.get(LOST_LETTER_KEY))?.found) return
    await $.store.set(LOST_LETTER_KEY, { ...saved, found: today })
    smallToast($, '📮 ' + t("{mon} found the postman's lost letter! The Journal has what it says.", { mon: nameOf(S.mon) }))
    await note($, 'letter', t("{mon} found the postman's lost letter. It reads: “{text}”", { mon: nameOf(S.mon), text: t(letterOfMonth(saved.month)) }), S.mon)
    return
  }
  // One lost and not found yet waits to be, the month turned or not, before the next is counted
  if (saved?.lostAt && !saved.found && saved.lostAt <= today) return
  const letter = saved?.month === month ? saved : { month, turns: 0 }
  if (letter.lostAt) return
  const { turns, due, record } = await turnsToward($, LOST_LETTER_KEY, letter, 'month', month, lostTurn(month))
  if (!due || !(await claimed($, LOST_LETTER_CLAIM_KEY))) return
  const place = KANTO_ROUTES[hashOf(month) % KANTO_ROUTES.length].name
  await $.store.set(LOST_LETTER_KEY, { ...record, turns, lostAt: today, place })
  smallToast($, '📮 ' + t('The postman dropped a letter somewhere around {place}. Keep an eye out!', { place: placeWords(place) }))
  await note($, 'letter', t('The postman dropped a letter somewhere around {place}', { place: placeWords(place) }))
}
