// The gardener's herbarium: a card for each of the garden's berries, stamped as it is first picked,
// with the day of that pick, how many were picked in all, and the most picked at once, gold once
// HERBARIUM_GOLD are picked; every card gold, the herbarium is complete. Kept with the helpers'
// work, as gardenwork.js has it, under herbarium, by berry, as { first, total, best }, counted
// from the version that brought it.
import { GARDEN_BERRIES } from './garden.js'
import { fullDate } from './dates.js'
import { itemName, t } from './i18n.js'

export const HERBARIUM_GOLD = 100
const countOf = (n) => (Number.isInteger(n) && n > 0 ? n : 0)
const cardOf = (saved) => (Number.isFinite(saved?.first) ? { first: saved.first, total: countOf(saved.total), best: countOf(saved.best) } : null)

// The herbarium as saved, each card sound and one with no first pick none; berries this version
// doesn't know, as a later version's, kept as saved
export function herbariumOf(saved) {
  const later = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const known = Object.keys(GARDEN_BERRIES).flatMap((berry) => (cardOf(later[berry]) ? [[berry, cardOf(later[berry])]] : []))
  const rest = Object.fromEntries(Object.entries(later).filter(([berry]) => !Object.hasOwn(GARDEN_BERRIES, berry)))
  return { ...rest, ...Object.fromEntries(known) }
}

// The herbarium with the berries picked, each { berry, count, at }, at when it was picked, or ms
export function withPicks(herbarium, picks, ms) {
  const next = { ...herbarium }
  for (const { berry, count, at } of picks) {
    if (!Object.hasOwn(GARDEN_BERRIES, berry) || !(count > 0)) continue
    const card = next[berry]
    next[berry] = { first: card?.first ?? at ?? ms, total: (card?.total ?? 0) + count, best: Math.max(card?.best ?? 0, count) }
  }
  return next
}

export const isGold = (card) => (card?.total ?? 0) >= HERBARIUM_GOLD
export const goldCount = (herbarium) => Object.keys(GARDEN_BERRIES).filter((berry) => isGold(herbarium[berry])).length
export const isComplete = (herbarium) => goldCount(herbarium) === Object.keys(GARDEN_BERRIES).length

// What a pick brought the herbarium, from was to now: the berries stamped first, those gone gold,
// and whether it is complete now
export const herbariumNews = (was, now) => ({
  stamped: Object.keys(GARDEN_BERRIES).filter((berry) => !was[berry] && now[berry]),
  gold: Object.keys(GARDEN_BERRIES).filter((berry) => !isGold(was[berry]) && isGold(now[berry])),
  complete: !isComplete(was) && isComplete(now),
})

// The herbarium in words: its head, how many of its cards are gold, and each card, how many of its
// berry were picked in all, the most at once, and the day it was first picked
export const herbariumHead = (herbarium) => '🌿 ' + t('Herbarium · {n}/{all} gold', { n: goldCount(herbarium), all: Object.keys(GARDEN_BERRIES).length })
const pickedLine = (card) => (isGold(card) ? t('{n} picked ✓', { n: card.total }) : t('{n}/{gold} picked', { n: card.total, gold: HERBARIUM_GOLD }))
export const cardLines = (card) =>
  card ? [pickedLine(card), t('Best: {n} at once', { n: card.best }), t('First: {date}', { date: fullDate(new Date(card.first)) })] : [t('Not picked yet')]
export const herbariumLines = (herbarium) => [
  herbariumHead(herbarium),
  ...Object.entries(GARDEN_BERRIES).map(([key, berry]) => '  ' + itemName(berry.item) + ': ' + cardLines(herbarium[key]).join(' · ')),
]

// The herbarium as a restore keeps it: the backup's, each berry's card the save's where that one
// is further along, with more picked, dated from the earlier first pick; the backup's as it was
// where none is
export function furtherHerbarium(backup, saved) {
  const kept = herbariumOf(backup)
  const own = herbariumOf(saved)
  const further = Object.keys(GARDEN_BERRIES).filter((berry) => own[berry] && own[berry].total > (kept[berry]?.total ?? 0))
  if (further.length === 0) return backup
  return { ...kept, ...Object.fromEntries(further.map((berry) => [berry, { ...own[berry], first: Math.min(own[berry].first, kept[berry]?.first ?? Infinity) }])) }
}
