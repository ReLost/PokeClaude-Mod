// Someone you met once, long ago, drops by to say they remember you: one of the errand givers,
// whose record keeps the day you met them and the place it was. The oldest meeting goes first,
// each of them comes once, no sooner than REMEMBER_DAYS after the meeting and no more than one
// a month, and never while someone else is over. Kept under remembered as { [key]: day }.
// Cozy mode has them too, as nothing of this is a battle or the story.

import { ERRANDS, errandsOf } from '../errands.js'
import { focusOn } from '../focus.js'
import { dayKey } from '../journal.js'
import { placeWords } from '../routes.js'
import { S } from '../state.js'
import { plural } from '../texts.js'
import { visitBusy, visitScene } from './gyms.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { claimed } from './saving.js'
import { t } from '../i18n.js'
import { ERRANDS_KEY, REMEMBERED_KEY, REMEMBER_CLAIM_KEY } from '../storekeys.js'

// How long after the meeting they may come back, and how long between two of them
const REMEMBER_DAYS = 90
const AGAIN_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000
// How long each line they say stands over the scene
const LINE_MS = 9000
const MONTH_MS = 30 * DAY_MS

// The whole months between two times, at least one, as the visit counts them
const monthsBetween = (then, now) => Math.max(1, Math.floor((now - then) / MONTH_MS))

// The days kept sound: a key of an errand that is, with a day as a day
const rememberedOf = (saved) =>
  Object.fromEntries(Object.entries(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}).filter(([key, day]) => ERRANDS[key] && typeof day === 'string'))

// The meeting that has waited longest for a word, or null: met long enough ago, not said
// already, and nothing said to you by anyone for AGAIN_DAYS
export function oldestMeeting(errands, said, now) {
  const last = Object.values(said).sort().at(-1)
  if (last && now - Date.parse(last) < AGAIN_DAYS * DAY_MS) return null
  const met = Object.entries(errands)
    .filter(([key, record]) => ERRANDS[key] && !said[key] && Number.isFinite(record.met) && now - record.met >= REMEMBER_DAYS * DAY_MS)
    .sort((a, b) => a[1].met - b[1].met)
  return met.length > 0 ? { key: met[0][0], met: met[0][1].met } : null
}

// What they say: when and where you met, and a word for what you have come to since
export function rememberLines(key, months, badges) {
  const npc = ERRANDS[key]
  const first = t("Well, if it isn't you! We met at {place}, {months} ago. I never forget a trainer.", { place: placeWords(npc.at), months: plural(months, 'month'), n: months })
  const then =
    badges > 0
      ? t('You were just starting out then. {badges} of the eight badges now! Good for you.', { badges, n: badges })
      : t('You were just starting out then, and here you still are. That is the part most trainers skip.')
  return [first, then]
}

// A word in the Journal, so a visit months apart is still there to read
const notedWords = (key, months) => t('{who} dropped by, {months} after you met', { who: t(ERRANDS[key].who), months: plural(months, 'month'), n: months })

// The day this session last looked: a visit comes once a month at the most, so the errands are
// read once a day rather than at every answered turn
let lookedOn = null
export async function someoneRemembers($) {
  if (S.choosing || S.wild || focusOn() || visitBusy()) return
  const today = dayKey(S.nowMs)
  if (lookedOn === today) return
  const errands = errandsOf(await $.store.get(ERRANDS_KEY))
  if (Object.keys(errands).length === 0) return
  const said = rememberedOf(await $.store.get(REMEMBERED_KEY))
  // Looked, so nothing more is read today, whatever the look came to
  lookedOn = today
  const meeting = oldestMeeting(errands, said, S.nowMs)
  if (!meeting || !(await claimed($, REMEMBER_CLAIM_KEY))) return
  const npc = ERRANDS[meeting.key]
  const months = monthsBetween(meeting.met, S.nowMs)
  const lines = rememberLines(meeting.key, months, Object.keys(S.gyms).length)
  // Over the scene first, written down after: one that never reached the scene is one to come.
  // The scene is read again here, as the reads above it gave someone else the room to arrive,
  // and visitScene would cut them short rather than wait.
  if (visitBusy()) return
  visitScene({ title: '', leader: t(npc.who), portraits: [npc.npc], type: null, key: 'remember-' + meeting.key, team: [] }, lines.map((says) => ({ portraits: [npc.npc], says, npc: true, ms: LINE_MS })))
  await $.store.set(REMEMBERED_KEY, { ...said, [meeting.key]: today })
  await note($, 'event', notedWords(meeting.key, months))
  panesChanged()
  $.ui.invalidate('ui.render')
}
