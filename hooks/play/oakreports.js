// Professor Oak's reports on the Pokédex, told under the scene like the rest of his news: a call
// early each week about the week gone by, and a rating as the kinds caught pass each of
// RATED_AT, each with a hint of what's still missing. The facts go in the news's key, as the
// week and the Pokédex stood when it was told, so his words stay as he said them.

import { caughtCountOf, comesWild, DEX, dexKey, isCaught } from '../dex.js'
import { dayKey } from '../journal.js'
import { ROUTES, wildOf } from '../routes.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { MON_TYPES, TYPES } from '../types.js'
import { weekOf } from '../weekly.js'
import { oakTells } from './guide.js'
import { claimed } from './saving.js'
import { plural } from '../texts.js'
import { t } from '../i18n.js'
import { DEX_KEY, DEX_RATED_CLAIM_KEY, DEX_RATED_KEY, OAK_CALL_CLAIM_KEY, OAK_CALL_KEY } from '../storekeys.js'

const DAY_MS = 24 * 60 * 60 * 1000
const SHOW_DEX = { key: 'open-dex', label: '📕 Open the Pokédex' }

// The type with the most kinds still to catch that come wild, and a place of the journey one of
// them is found at, as [type, place index], or [] with none; Cozy mode, which sets the journey
// aside, names no place
export function missingHint(dex) {
  const missing = (type) => DEX.filter((key) => MON_TYPES[key]?.includes(type) && !isCaught(dex[key]) && comesWild(key, dex))
  const [type] = TYPES.map((t) => [t, missing(t).length]).filter(([, n]) => n > 0).toSorted((a, b) => b[1] - a[1])[0] ?? []
  if (!type) return []
  const wanted = missing(type)
  const place = S.cozy ? -1 : ROUTES.findIndex((p) => wildOf(p).some((key) => wanted.includes(dexKey(key))))
  return [type, place]
}
export const hintWords = (type, place) =>
  !type ? '' : ROUTES[place] ? t(' Not many {type} types caught yet: try {place}.', { type, place: ROUTES[place].icon + ' ' + ROUTES[place].name }) : t(' Not many {type} types caught yet.', { type })

// The week's Monday at midnight in local time, the week as weekOf keys it
const mondayOf = (ms) => {
  const [year, month, date] = weekOf(dayKey(ms)).split('-').map(Number)
  return new Date(year, month - 1, date).getTime()
}
// The answered turn of the week's first day of work the call comes on: the 1st to 5th, the
// same in every session, by the week
const callTurn = (week) => 1 + ([...week].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5)

// Each answered turn counts toward the week's call, saved under oakCall as { week, turns, told },
// and the turn callTurn names tells it: the kinds first caught last week, the Pokédex's count,
// and a hint. Told once a week, by one session, once the Pokédex is open.
export async function weeklyCall($) {
  if (S.choosing || !isOpen('collection')) return
  const monday = mondayOf(S.nowMs)
  const week = dayKey(monday)
  const saved = await $.store.get(OAK_CALL_KEY)
  const call = saved?.week === week ? saved : { week, turns: 0, told: false }
  if (call.told) return
  const turns = (Number(call.turns) || 0) + 1
  const due = turns >= callTurn(week)
  await $.store.set(OAK_CALL_KEY, { week, turns, told: due })
  if (!due || !(await claimed($, OAK_CALL_CLAIM_KEY))) return
  await oakTells($, callNews(await savedDex($), monday))
}

// The Pokédex as saved, an empty one for none
async function savedDex($) {
  const stored = await $.store.get(DEX_KEY)
  return stored && typeof stored === 'object' ? stored : {}
}
// The week's call as news: the kinds first caught the week before monday, the count, a hint
function callNews(dex, monday) {
  const day = new Date(monday)
  const before = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 7).getTime()
  const fresh = DEX.filter((key) => isCaught(dex[key]) && dex[key].caught >= before && dex[key].caught < monday).length
  const [type, place] = missingHint(dex)
  return ['call', dayKey(monday), fresh, caughtCountOf(dex), type ?? '', place ?? -1].join(':')
}
// The rating of reached as news, with a hint unless the Pokédex is complete
function ratingNews(dex, reached) {
  const [type, place] = reached < DEX.length ? missingHint(dex) : []
  return ['rating', reached, type ?? '', place ?? -1].join(':')
}

// This week's call and the rating the Pokédex has reached, as the save stands, for /pokemon
// guide to show with nothing saved; no rating under the first
export async function sampleReports($) {
  const dex = await savedDex($)
  const reached = RATED_AT.filter((n) => caughtCountOf(dex) >= n).at(-1)
  return { call: callNews(dex, mondayOf(S.nowMs)), rating: reached ? ratingNews(dex, reached) : null }
}

// The Pokédex rated as its count passes each of RATED_AT, the highest told saved under
// dexRated; a save meeting the ratings with some passed hears the highest of them alone
export const RATED_AT = [10, 25, 50, 75, 100, 125, 151]
// The rating this session last checked, so the store is read only once the count passes another
let checked = null
export async function rateDex($) {
  if (S.choosing || !isOpen('collection')) return
  const passed = RATED_AT.filter((n) => S.caughtCount >= n).at(-1) ?? 0
  if (passed === 0 || passed === checked) return
  checked = passed
  const dex = await savedDex($)
  const reached = RATED_AT.filter((n) => caughtCountOf(dex) >= n).at(-1) ?? 0
  if (reached <= (Number(await $.store.get(DEX_RATED_KEY)) || 0)) return
  await $.store.set(DEX_RATED_KEY, reached)
  if (!(await claimed($, DEX_RATED_CLAIM_KEY))) return
  await oakTells($, ratingNews(dex, reached))
}

const RATINGS = {
  10: "Ten kinds already! You're getting the hang of it. Each new place has mons of its own, so keep moving.",
  25: '25 kinds! Your Pokédex is filling up nicely. Caves and water hold kinds you won\'t find in the grass.',
  50: '50 kinds! Some mons come only in the rain, at night, or for a reason of their own. Keep your eyes open.',
  75: "75 kinds! That's half of Kanto. Trades and Eggs bring the ones the wild never will.",
  100: "100 kinds! Now that's a real Pokédex. The rarest show themselves only at special places, or to a trainer who has faced Team Rocket and entered the Hall of Fame.",
  125: '125 kinds! Only a few remain, legends and gifts most of them.',
  151: "Every one of the 151! Your Pokédex is complete. I couldn't be prouder.",
}

// His words for the rating at rated kinds, one of RATED_AT, as the Lab shows the latest
export const ratingWords = (rated) => (Object.hasOwn(RATINGS, rated) ? t(RATINGS[rated]) : null)

// What Oak says of a report's news, like "call:2026-11-02:4:81:Water:3" or "rating:75:Ice:18",
// or null for one that isn't a report
export function reportNewsOf(news) {
  const [kind, ...facts] = news.split(':')
  if (kind === 'call' && facts.length === 5) {
    const [, fresh, total, type, place] = facts
    const week =
      Number(fresh) === 0
        ? t('A quiet week: no new kinds, {total} in all. Rest is good for a trainer too.', { total })
        : t('Ah, {fresh} new {kinds} last week, {total} in all!', { fresh, total, kinds: Number(fresh) === 1 ? 'kind' : 'kinds' }) + ' ' + t(Number(fresh) >= 5 ? 'Impressive!' : 'Good going.')
    const done = Number(total) >= DEX.length ? t(' The Pokédex is complete, and every week with you is a pleasure.') : hintWords(type, Number(place))
    return { cozy: true, show: SHOW_DEX, says: '📞 ' + week + done }
  }
  if (kind === 'rating' && facts.length === 3 && Object.hasOwn(RATINGS, facts[0])) {
    const [rated, type, place] = facts
    return { cozy: true, show: SHOW_DEX, says: t(RATINGS[rated]) + hintWords(type, Number(place)) }
  }
  // A year since a Trainer level was reached
  if (kind === 'level-year' && facts.length === 2) {
    const [level, years] = facts.map(Number)
    return { cozy: false, show: null, says: '🎓 ' + t('{years} since you reached Trainer Lv. {level}. You have come a long way.', { years: plural(years, 'year'), n: years, level }) }
  }
  // Back after days away: how long it was, and what ripened meanwhile
  if (kind === 'away' && facts.length === 2) {
    const [days, ripe] = facts.map(Number)
    const garden = ripe > 0 ? ' ' + t(ripe === 1 ? '{n} berry ripened in your garden while you were away.' : '{n} berries ripened in your garden while you were away.', { n: ripe }) : ''
    return { cozy: true, show: null, says: '👋 ' + t('Welcome back! {days} since you were last here, and your mon has been waiting.', { days: plural(days, 'day'), n: days }) + garden }
  }
  // The journey's anniversary: the years, and all it came to
  if (kind === 'journey' && facts.length === 7) {
    const [years, turns, caught, badges, fame, legends, level] = facts.map(Number)
    const more = [...(fame > 0 ? [t('Champion × {n}', { n: fame })] : []), ...(legends > 0 ? [t('legends caught: {n}', { n: legends })] : [])]
    const sum = t('Since then: answered turns {turns}, kinds caught {caught} of {all}, badges {badges} of 8, Trainer Lv. {level}', { turns, caught, all: DEX.length, badges, level })
    return { cozy: true, show: null, says: '🎂 ' + t('{years} since your journey began!', { years: plural(years, 'year'), n: years }) + ' ' + sum + more.map((words) => ', ' + words).join('') + '. ' + t("Here's to the next year!") }
  }
  return null
}
