// The day's quests in play: rolled as a day's first event comes, moved on by what happens in
// any session, and each one finished rewarded.

import { dropFor } from '../items.js'
import { dayKey } from '../journal.js'
import { ALL_DONE_ITEM, allDone, questsAfter, questsOf, questText, rolledQuests } from '../quests.js'
import { S } from '../state.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { panesChanged } from './panes.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'

// Today's quests as saved by any session, rolled now when the day has none yet. Rolled
// for an event, a toast tells what they are.
export async function todaysQuests($, { announce = false } = {}) {
  const day = dayKey(await $.clock.now())
  const saved = questsOf(await $.store.get('quests'), day)
  if (saved) {
    S.quests = saved
    return saved
  }
  const quests = rolledQuests(day, Math.random)
  await $.store.set('quests', quests)
  S.quests = quests
  if (announce) smallToast($, '📜 ' + t("Today's quests: {quests}. /pokemon quests shows how far along they are.", { quests: quests.list.map(questText).join(', ') }))
  return quests
}

// What happened moves the day's quests on, as quests.js has it: caught, turn, failed, pet,
// feed, bugFixed, or wornOut, with detail the mon it was about. One at a time, as the store
// is read and written for each.
let questWrites = Promise.resolve()
export function questEvent($, event, detail = null) {
  questWrites = questWrites.then(() => moveQuests($, event, detail)).catch((err) => logOnce($, err))
  return questWrites
}

// A quest the event finishes gives an item, and the last of the three a Rare Candy too. Most
// events concern no quest, so the copy kept since the last one, or the last sync, spares a
// read of the store.
async function moveQuests($, event, detail) {
  if (!S.questsOn) return
  const kept = S.quests?.day === dayKey(S.nowMs) ? S.quests : null
  if (kept && JSON.stringify(questsAfter(kept, event, detail).quests) === JSON.stringify(kept)) return
  const quests = await todaysQuests($, { announce: true })
  const { quests: next, justDone } = questsAfter(quests, event, detail)
  if (JSON.stringify(next) === JSON.stringify(quests)) return
  await $.store.set('quests', next)
  S.quests = next
  panesChanged()
  for (const i of justDone) {
    note($, 'quest', t('Quest done: {quest}', { quest: questText(next.list[i]) }))
    await giveItem($, dropFor('quest', 'common', Math.random), t('for a quest done'))
  }
  if (justDone.length > 0 && allDone(next)) await giveItem($, ALL_DONE_ITEM, t("for all of today's quests"))
}
