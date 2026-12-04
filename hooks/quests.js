import { dexKey, waitsOn, WILD } from './dex.js'
import { MON_TYPES, TYPES } from './types.js'
import { t } from './i18n.js'

// The day's quests: three a day, picked at random from QUESTS as the day's first answered
// turn or /pokemon quests finds a new day, and kept in the store for every session as
// { day, list }. Each quest is { kind, goal, done, type? for a catch of a type, names? the
// mons petted }, done counting up to goal. All three finished give a Rare Candy and an item
// besides, one alone nothing.

const QUESTS_A_DAY = 3
export const ALL_DONE_ITEM = 'Rare Candy'

// What each kind asks, its goal, and the event that moves it on: caught (a wild mon caught,
// with its mon), turn (an answered turn), failed (a failed call, which starts a clean run
// over), pet (with the mon petted), feed, bugFixed, and wornOut (a foe worn out)
const QUESTS = {
  catch: { goal: 3, on: 'caught', text: () => t('Catch 3 wild mons') },
  catchType: { goal: 1, on: 'caught', text: (q) => t('Catch a {type} type', { type: q.type }) },
  turns: { goal: 15, on: 'turn', text: () => t('Answer 15 turns') },
  clean: { goal: 5, on: 'turn', text: () => t('Finish 5 turns in a row with no failed call') },
  pets: { goal: 3, on: 'pet', text: () => t('Pet 3 different mons') },
  feeds: { goal: 5, on: 'feed', text: () => t('Feed your mons 5 berries') },
  bug: { goal: 1, on: 'bugFixed', text: () => t('Fix a Bug') },
  wornOut: { goal: 1, on: 'wornOut', text: () => t('Wear out a wild mon in battle') },
}

// The types a wild mon of a first form may be, so a catch of each can happen any day, as a
// middle form waits on its first one caught
export const WILD_TYPES = TYPES.filter((type) => WILD.some((key) => !waitsOn(key) && MON_TYPES[key]?.includes(type)))

// QUESTS_A_DAY quests of different kinds for day, by random
export function rolledQuests(day, random) {
  const kinds = Object.keys(QUESTS)
  const list = []
  while (list.length < QUESTS_A_DAY) {
    const kind = kinds.splice(Math.floor(random() * kinds.length), 1)[0]
    const type = kind === 'catchType' ? { type: WILD_TYPES[Math.floor(random() * WILD_TYPES.length)] } : {}
    list.push({ kind, goal: QUESTS[kind].goal, done: 0, ...type })
  }
  return { day, list }
}

// The saved quests, if they're day's; null for another day's or none
export const questsOf = (saved, day) => (saved && typeof saved === 'object' && saved.day === day && Array.isArray(saved.list) ? saved : null)

const finished = (q) => q.done >= q.goal

// One quest moved on by an event, as QUESTS has it: the same quest when the event is none of
// its business or it's finished
function questAfter(q, event, detail) {
  if (finished(q)) return q
  if (q.kind === 'clean' && event === 'failed') return { ...q, done: 0 }
  // The turn a call failed in ends no clean turn
  if (q.kind === 'clean' && detail === 'failed') return q
  if (QUESTS[q.kind].on !== event) return q
  if (q.kind === 'catchType' && !MON_TYPES[dexKey(detail)]?.includes(q.type)) return q
  if (q.kind === 'pets') {
    const names = q.names ?? []
    return names.includes(detail) ? q : { ...q, names: [...names, detail], done: names.length + 1 }
  }
  return { ...q, done: q.done + 1 }
}

// The quests after an event, and the ones it finished, as indexes in the list
export function questsAfter(quests, event, detail = null) {
  const list = quests.list.map((q) => questAfter(q, event, detail))
  const justDone = list.map((q, i) => (finished(q) && !finished(quests.list[i]) ? i : -1)).filter((i) => i >= 0)
  return { quests: { ...quests, list }, justDone }
}

export const questText = (q) => QUESTS[q.kind].text(q)
export const allDone = (quests) => quests.list.every(finished)
// Whether a quest not yet finished waits on a wild mon, to catch or to wear out
export const waitsOnWild = (quests) => quests.list.some((q) => !finished(q) && ['caught', 'wornOut'].includes(QUESTS[q.kind].on))

// Each quest in a line: a mark, its words, and how far along it is
export const questLines = (quests) =>
  quests.list.map((q) => (finished(q) ? '✓ ' : '○ ') + questText(q) + (finished(q) || q.goal === 1 ? '' : ', ' + q.done + '/' + q.goal))

// /pokemon quests's answer, with the run of days of work in a row
export function questsText(quests, run) {
  const streak = run > 0 ? ' (' + (run === 1 ? t('{n} day of work in a row', { n: run }) : t('{n} days of work in a row', { n: run })) + ')' : ''
  const tail = allDone(quests) ? t('All done for today. New quests come tomorrow.') : t('All three done give a {item} and an item besides.', { item: ALL_DONE_ITEM })
  return [t("Today's quests") + streak + ':', ...questLines(quests).map((line) => '  ' + line), tail].join('\n')
}
