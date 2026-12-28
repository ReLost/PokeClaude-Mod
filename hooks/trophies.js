// The trophy case on the Trainer Card: the battles won worth keeping. What the save kept before
// 0.87.0 shows as it was, the Hall of Fame, the Battle Tower, the rematches, and Team Rocket's
// end; what it didn't, the Elite Four's members beaten, the rematches' days, and the longest
// run of trainer battles won, is counted from then on under trophies as { since, league: {
// [key]: { wins, first, last } }, rematch: { [key]: { first, last } }, streak, best, bestAt },
// since the day counting began, streak the run of wins going on, best the longest and bestAt
// its day.

import { rematchesOf, towerOf } from './challenges.js'
import { startedBefore } from './history.js'
import { GYMS, leagueOf, leagueStateOf } from './gyms.js'
import { JOHTO_GYMS, JOHTO_LEAGUE } from './gyms-johto.js'
import { ORANGE_CREW } from './gyms-orange.js'
import { isWon, storyOf } from './story.js'
import { t } from './i18n.js'
import { fullDate } from './dates.js'

const DAY = /^\d{4}-\d\d-\d\d$/
const isDay = (value) => typeof value === 'string' && DAY.test(value)
const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0)

// The saved case made sound: days as days, counts whole, a record missing its days left out
export function trophiesOf(saved) {
  const ok = saved && typeof saved === 'object' && !Array.isArray(saved)
  const dated = (map, wins) =>
    Object.fromEntries(
      Object.entries(ok && map && typeof map === 'object' && !Array.isArray(map) ? map : {})
        .filter(([, r]) => r && isDay(r.first) && isDay(r.last) && (!wins || count(r.wins) > 0))
        .map(([key, r]) => [key, { ...(wins ? { wins: r.wins } : {}), first: r.first, last: r.last }]),
    )
  return {
    since: ok && isDay(saved.since) ? saved.since : null,
    league: dated(ok ? saved.league : null, true),
    rematch: dated(ok ? saved.rematch : null, false),
    streak: count(ok ? saved.streak : 0),
    best: count(ok ? saved.best : 0),
    bestAt: ok && isDay(saved.bestAt) ? saved.bestAt : null,
  }
}

// The case with a trainer battle won or lost on day: a win carries the run on, an Elite Four
// member's or the Champion's counted and a rematch's dated, and a loss ends the run. battle is
// { key, league, rematch }: the trainer's key, whether it is one of the Plateau's, and for a
// rematch the key of the trainer it is with.
export function withBattle(trophies, battle, won, day) {
  const since = trophies.since ?? day
  if (!won) return { ...trophies, since, streak: 0 }
  const streak = trophies.streak + 1
  const better = streak > trophies.best
  const dated = (record) => ({ first: record?.first ?? day, last: day })
  return {
    ...trophies,
    since,
    streak,
    best: better ? streak : trophies.best,
    bestAt: better ? day : trophies.bestAt,
    league: battle.league ? { ...trophies.league, [battle.key]: { wins: (trophies.league[battle.key]?.wins ?? 0) + 1, ...dated(trophies.league[battle.key]) } } : trophies.league,
    rematch: battle.rematch ? { ...trophies.rematch, [battle.rematch]: dated(trophies.rematch[battle.rematch]) } : trophies.rematch,
  }
}

// A day as the card tells it, from a time or a YYYY-MM-DD
const dayWords = (at) => fullDate(typeof at === 'string' ? new Date(at + 'T12:00:00') : new Date(at))
// Every trainer's name by key, the gyms' and the Plateau's, Kanto's and Johto's, and the Orange Crew's,
// for the counts
const NAMES = Object.fromEntries([...GYMS, ...leagueOf(null), ...JOHTO_GYMS, ...JOHTO_LEAGUE, ...ORANGE_CREW].map((g) => [g.key, g.leader]))
const counted = (entries) => entries.map(([key, n]) => (NAMES[key] ?? key) + ' × ' + n).join(' · ')

// A Hall of Fame's line, its entries counted with the first day and the last
const fameLine = (fame, title) => {
  const last = fame.length > 1 ? ' · ' + t('last {date}', { date: dayWords(fame[fame.length - 1].at) }) : ''
  return '🏆 ' + title + ' · ' + t('first {date}', { date: dayWords(fame[0].at) }) + last
}
// A Plateau's members beaten, each with its wins
const membersBeaten = (members, trophies) => members.filter((m) => trophies.league[m.key]).map((m) => [m.key, trophies.league[m.key].wins])

// The case's lines from the save, each { id, words }, the id for the card's ✨ while it is new:
// the Hall of Fame and the Elite Four, Kanto's and Johto's, the rematches, the Battle Tower, the
// longest run of wins, and Team Rocket stopped for good. The card keeps them with the rest of its
// numbers, made once for a save as read.
export function trophyLines(save, trophies = trophiesOf(save.trophies)) {
  const fame = leagueStateOf(save.league).fame
  const johtoFame = leagueStateOf(save.johtoLeague).fame
  const made = []
  if (fame.length > 0) made.push({ id: 'trophy:fame', words: fameLine(fame, t('Hall of Fame × {n}', { n: fame.length })) })
  const members = membersBeaten(leagueOf(null), trophies)
  if (members.length > 0) made.push({ id: 'trophy:league', words: '🎖 ' + t('Elite Four and Champion') + ': ' + counted(members) })
  if (johtoFame.length > 0) made.push({ id: 'trophy:johtofame', words: fameLine(johtoFame, t("Johto's Hall of Fame × {n}", { n: johtoFame.length })) })
  const johtoMembers = membersBeaten(JOHTO_LEAGUE, trophies)
  if (johtoMembers.length > 0) made.push({ id: 'trophy:johtoleague', words: '🎖 ' + t("Johto's Elite Four and Champion") + ': ' + counted(johtoMembers) })
  const rematches = Object.entries(rematchesOf(save.rematches)).filter(([, r]) => r.wins > 0)
  if (rematches.length > 0) {
    const days = Object.values(trophies.rematch).map((r) => r.last).sort()
    const last = days.length > 0 ? ' · ' + t('last {date}', { date: dayWords(days[days.length - 1]) }) : ''
    made.push({ id: 'trophy:rematch', words: '🔁 ' + t('Rematches') + ': ' + counted(rematches.map(([key, r]) => [key, r.wins])) + last })
  }
  const tower = towerOf(save.tower)
  if (tower.best > 0 || tower.runs > 0) made.push({ id: 'trophy:tower', words: '🗼 ' + t('Battle Tower · best streak {best} · runs {runs}', { best: tower.best, runs: tower.runs }) })
  if (trophies.best > 0) made.push({ id: 'trophy:streak', words: '🔥 ' + t('Longest run of wins: {n}', { n: trophies.best }) + (trophies.bestAt ? ' · ' + dayWords(trophies.bestAt) : '') })
  const story = storyOf(save.story)
  if (isWon(story, 'return3')) made.push({ id: 'trophy:rocket', words: '🚀 ' + t('Team Rocket stopped for good') + ' · ' + dayWords(story.beats.return3.won) })
  return made
}

// Since when the case counts what the save kept no record of before, for a line under it: said
// only where the journey began before the counting did, as it has nothing to tell a save that
// began after
export const countedSince = (since, began, now) =>
  since && startedBefore(began, since, now) ? t('Elite Four wins and runs of wins counted since {date}', { date: dayWords(since) }) : null
