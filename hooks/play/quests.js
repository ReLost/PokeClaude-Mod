// The day's quests in play: rolled as a day's first event comes, moved on by what happens in
// any session, and all three finished rewarded.

import { dropFor } from '../items.js'
import { inTerminal } from '../surface.js'
import { ALL_DONE_ITEM, allDone, questsAfter, questsOf, questText, rolledQuests } from '../quests.js'
import { S } from '../state.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { note } from './journaling.js'
import { markId } from './sessions.js'
import { panesChanged } from './panes.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { QUESTS_KEY, QUESTS_PAID_KEY } from '../storekeys.js'

// Today's quests as saved by any session, rolled now when the day has none yet. Rolled
// for an event, a toast tells what they are.
export async function todaysQuests($, { announce = false } = {}) {
  const now = await $.clock.now()
  const day = dayKey(now)
  const raw = await $.store.get(QUESTS_KEY)
  // A day before the one saved, as a clock or a time zone set back brings, goes on with the
  // later day's quests, paid once
  // The next day on the calendar, so a day of 23 or 25 hours, as clocks change, is still one
  const today = new Date(now)
  const tomorrow = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime())
  // One kept further ahead than tomorrow, as a clock set wrong once leaves, rolls today's anew
  const later = typeof raw?.day === 'string' && raw.day > day && raw.day <= tomorrow ? questsOf(raw, raw.day) : null
  const saved = later ?? questsOf(raw, day)
  if (saved) {
    S.quests = saved
    return saved
  }
  const quests = rolledQuests(day, Math.random)
  await $.store.set(QUESTS_KEY, quests)
  S.quests = quests
  // Told in a terminal, as the desktop's Today strip shows them already
  if (announce && inTerminal()) smallToast($, '📜 ' + t("Today's quests: {quests}. /pokemon quests shows how far along they are.", { quests: quests.list.map(questText).join(', ') }))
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

// A quest as this event left it and as another session saved it meanwhile: the mons petted in
// either, the further count of the rest, and a clean run broken there broken here too, as it was
// before this event, 'before'
export function keptAhead(q, theirs, before) {
  if (theirs?.kind !== q.kind || theirs.type !== q.type) return q
  if (q.kind === 'pets') {
    const names = [...new Set([...(theirs.names ?? []), ...(q.names ?? [])])]
    return { ...q, names, done: Math.min(q.goal, names.length) }
  }
  if (q.kind === 'clean') {
    // Finished in the other, it stays finished
    if (theirs.done >= theirs.goal) return { ...q, done: theirs.done }
    const was = before?.done ?? 0
    // Broken in either, it stays broken; else the further of the two
    if (theirs.done < was || q.done < was) return { ...q, done: Math.min(q.done, theirs.done) }
    return theirs.done > q.done ? { ...q, done: theirs.done } : q
  }
  return theirs.done > q.done ? { ...q, done: theirs.done } : q
}
const done = (q) => q.done >= q.goal

// A quest the event finishes goes in the journal, and the last of the three gives a Rare Candy
// and an item from the quests' own. Most
// events concern no quest, so the copy kept since the last one, or the last sync, spares a
// read of the store.
async function moveQuests($, event, detail) {
  if (!S.questsOn) return
  const kept = S.quests?.day === dayKey(S.nowMs) ? S.quests : null
  if (kept && JSON.stringify(questsAfter(kept, event, detail).quests) === JSON.stringify(kept)) return
  const quests = await todaysQuests($, { announce: true })
  const { quests: next } = questsAfter(quests, event, detail)
  if (JSON.stringify(next) === JSON.stringify(quests)) return
  // Read once more just before the write, so a quest another session moved on meanwhile keeps
  // its progress; a clean run this event broke stays broken
  const stored = await $.store.get(QUESTS_KEY)
  // Another session rolled the next day's meanwhile: those stand, this event's day gone
  if (typeof stored?.day === 'string' && stored.day !== next.day) return
  const latest = questsOf(stored, next.day)
  const merged = latest ? { ...next, list: next.list.map((q, i) => keptAhead(q, latest.list[i], quests.list[i])) } : next
  await $.store.set(QUESTS_KEY, merged)
  S.quests = merged
  // Done by this event, as neither it before nor the other session had it done
  const finished = merged.list.map((q, i) => (done(q) && !done(quests.list[i]) && !(latest && done(latest.list[i])) ? i : -1)).filter((i) => i >= 0)
  panesChanged()
  for (const i of finished) note($, 'quest', t('Quest done: {quest}', { quest: questText(merged.list[i]) }))
  // All three, once: by the event that finished the last, never one the other session paid for
  if (finished.length === 0 || !allDone(merged) || (latest && allDone(latest))) return
  // Two sessions finishing the last together mostly pay it once: the day's mark that stands pays
  if ((await $.store.get(QUESTS_PAID_KEY))?.day === merged.day) return
  const me = await markId($)
  await $.store.set(QUESTS_PAID_KEY, { day: merged.day, by: me })
  if ((await $.store.get(QUESTS_PAID_KEY))?.by !== me) return
  await giveItem($, ALL_DONE_ITEM, t("for all of today's quests"))
  await giveItem($, dropFor('quest', 'common', Math.random), t("for all of today's quests"))
}
