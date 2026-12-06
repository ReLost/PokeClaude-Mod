// Professor Oak's type quiz: once a week, from Wednesday, he asks in his row which of four types
// is super effective against one: a right pick gets a berry and his praise, and either way he
// tells the answer; a pick not made by the next day, he tells it then. The week picks the
// question, the same in every session. Kept under typeQuiz as { week, from, turns, type, answer,
// choices, chart, asked, answered, revealed, tried }, chart the type chart it was asked under, each
// week's under typeQuizShelf as { week, type, answer, right } for the Lab's shelf. A tab of the
// Lab's, Lv. 4 on; Cozy mode sets it aside.

import { goldSilver } from '../johto.js'
import { ALL_TYPES, matchup, typesNow } from '../types.js'
import { dayKey } from '../journal.js'
import { hashBy } from '../periods.js'
import { S } from '../state.js'
import { bySurface } from '../surface.js'
import { cozyAside } from '../modes.js'
import { isOpen } from '../trainerlevel.js'
import { weekOf } from '../weekly.js'
import { giveOrOwe } from './bag.js'
import { oakTells } from './guide.js'
import { askedIn, berryFor, choicesAround, dropNews, overdue, shelveWeek, unrevealedBefore } from './quiz.js'
import { claimed, claimedAsRead } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { plainLetters, t, typeName } from '../i18n.js'
import { DEBUG_KEY, TYPE_QUIZ_CLAIM_KEY, TYPE_QUIZ_KEY, TYPE_QUIZ_SHELF_KEY } from '../storekeys.js'

export const TYPE_QUIZ = 'typequiz:'
export const TYPE_QUIZ_ANSWER = 'typequiz-answer:'
const CHOICES = 4
const SEED = 29
// The days of the week before it comes, Monday and Tuesday, and the answered turn from Wednesday
// it comes on, the 5th to the 9th
const MIDWEEK = 2
export const typeQuizTurn = (week) => 5 + (hashBy(week, SEED) % 5)

// The week's question: a type, one type super effective against it, and the types to pick from,
// that one among three that aren't
export function typeQuizOf(week) {
  const h = hashBy(week, SEED)
  const types = typesNow()
  const type = types[h % types.length]
  const strong = types.filter((a) => matchup([a], [type]) > 1)
  const answer = strong[Math.floor(h / types.length) % strong.length]
  return { type, answer, choices: choicesAround(answer, types.filter((a) => matchup([a], [type]) <= 1), CHOICES, h) }
}

// Each week's question once answered or told, for the Lab's shelf
export const typeShelfOf = (saved) =>
  Array.isArray(saved) ? saved.filter((q) => q && typeof q.week === 'string' && ALL_TYPES.includes(q.type) && ALL_TYPES.includes(q.answer)).map((q) => ({ week: q.week, type: q.type, answer: q.answer, right: q.right === true })) : []
async function shelve($, quiz, right) {
  if (quiz.tried || typeof quiz.week !== 'string' || !ALL_TYPES.includes(quiz.type) || !ALL_TYPES.includes(quiz.answer)) return
  await shelveWeek($, TYPE_QUIZ_SHELF_KEY, { week: quiz.week, type: quiz.type, answer: quiz.answer, right }, typeShelfOf)
}
// The type chart as it stands, gen 1's or Gold and Silver's, and a question asked under the other,
// whose answer and choices it no longer holds to; one saved before the chart was kept isn't told
const chartNow = () => (goldSilver() ? 'gold-silver' : 'red-blue')
const staleChart = (saved) => typeof saved?.chart === 'string' && saved.chart !== chartNow()
// A question waiting for its pick asked anew under the chart as it stands, the week's own, its last
// one's row dropped
async function askAnew($, saved) {
  const { type, answer, choices } = typeQuizOf(saved.week)
  await $.store.set(TYPE_QUIZ_KEY, { ...saved, type, answer, choices, chart: chartNow() })
  await dropNews($, TYPE_QUIZ)
  await oakTells($, TYPE_QUIZ + type + ':' + choices.join(','))
}

// A question as saved, sound enough to answer: its answer among its types to pick
const askedOf = (saved) => saved?.asked && ALL_TYPES.includes(saved.type) && Array.isArray(saved.choices) && saved.choices.every((type) => ALL_TYPES.includes(type)) && saved.choices.includes(saved.answer)

export async function weeklyTypeQuiz($) {
  if (S.choosing || S.cozy || !isOpen('lab')) return
  const today = dayKey(S.nowMs)
  const saved = await $.store.get(TYPE_QUIZ_KEY)
  // A pick not made by the next day, or by the week's end, is told
  if (askedOf(saved) && overdue(saved, today) && !saved.answered && !saved.revealed && (await claimedAsRead($, TYPE_QUIZ_CLAIM_KEY, TYPE_QUIZ_KEY, saved))) await revealMissed($, saved)
  const week = weekOf(today)
  const quiz = saved && saved.week === week ? saved : { week }
  // This week's, asked before Gold and Silver's rules came or went, asked anew
  if (askedOf(quiz) && !quiz.answered && !quiz.revealed && staleChart(quiz) && (await claimedAsRead($, TYPE_QUIZ_CLAIM_KEY, TYPE_QUIZ_KEY, saved))) return askAnew($, quiz)
  // Last week's, asked late and not a day old yet, waits to be told before this week's count begins
  if (quiz.asked || (askedOf(saved) && unrevealedBefore(saved, week)) || (new Date(S.nowMs).getDay() + 6) % 7 < MIDWEEK) return
  const { turns, due, record } = await turnsToward($, TYPE_QUIZ_KEY, quiz, 'week', week, typeQuizTurn(week))
  if (!due || !(await claimed($, TYPE_QUIZ_CLAIM_KEY)) || (await askedIn($, TYPE_QUIZ_KEY, week))) return
  const { type, answer, choices } = typeQuizOf(week)
  await $.store.set(TYPE_QUIZ_KEY, { ...record, turns, type, answer, choices, chart: chartNow(), asked: today, askedAt: S.nowMs })
  await oakTells($, TYPE_QUIZ + type + ':' + choices.join(','))
}

// A question not answered, told: on the shelf, its news dropped, and the answer in his row
async function revealMissed($, saved) {
  await $.store.set(TYPE_QUIZ_KEY, { ...saved, revealed: true })
  await shelve($, saved, false)
  await dropNews($, TYPE_QUIZ)
  await oakTells($, TYPE_QUIZ_ANSWER + saved.type + ':' + saved.answer + ':missed')
}

// /pokemon typequiz, debug: Oak asks now, a question picked afresh, answered as this week's
export async function typeQuizCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: "Professor Oak's quiz is set aside in Cozy mode." }
  const week = weekOf(dayKey(S.nowMs))
  const { type, answer, choices } = typeQuizOf(week + '#' + S.tick)
  await dropNews($, TYPE_QUIZ)
  await $.store.set(TYPE_QUIZ_KEY, { week, turns: typeQuizTurn(week), type, answer, choices, chart: chartNow(), asked: dayKey(S.nowMs), tried: true })
  await oakTells($, TYPE_QUIZ + type + ':' + choices.join(','))
  return { text: 'Professor Oak asks his type quiz now, in his row.' }
}

// Whether a pick names a type, in English or as the language picked names it
const namedAs = (type, pick) => [type, typeName(type)].some((name) => plainLetters(name) === plainLetters(pick))
export const namesType = (pick) => ALL_TYPES.some((type) => namedAs(type, pick))

// The answer and the type it's super effective against, as a sentence of his has them
const answerWords = (type, answer) => ({ type: typeName(type, 'of'), answer: typeName(answer, 'word') })

// A pick, from a button or /pokemon guess: right or wrong, Oak tells the answer, a berry for a
// right one; a pick with no question on, or after one, is answered so. Two presses at once are
// one answer.
let answering = null
export function answerTypeQuiz($, pick) {
  answering ??= answerNow($, pick).finally(() => (answering = null))
  return answering
}
async function answerNow($, pick) {
  if (S.cozy) return cozyAside("Professor Oak's quiz", 'is')
  const saved = await $.store.get(TYPE_QUIZ_KEY)
  if (!askedOf(saved) || saved.answered || saved.revealed) return { text: t('Professor Oak has no type quiz waiting for you now.') }
  const named = saved.choices.find((type) => namedAs(type, pick))
  if (!named) return { text: t('Pick one of the types Professor Oak gave: {types}.', { types: saved.choices.map((type) => typeName(type)).join(', ') }) }
  if (!(await claimedAsRead($, TYPE_QUIZ_CLAIM_KEY, TYPE_QUIZ_KEY, saved))) return { text: t('Professor Oak has no type quiz waiting for you now.') }
  if (staleChart(saved)) {
    await askAnew($, saved)
    return { text: t("Johto's type chart changed the answer, so Professor Oak asks his type quiz anew in his row.") }
  }
  const right = named === saved.answer
  await $.store.set(TYPE_QUIZ_KEY, { ...saved, answered: right ? 'right' : 'wrong' })
  await shelve($, saved, right)
  await dropNews($, TYPE_QUIZ)
  await oakTells($, TYPE_QUIZ_ANSWER + saved.type + ':' + saved.answer + ':' + (right ? 'right' : 'wrong'))
  if (right) await giveOrOwe($, berryFor(saved.week + TYPE_QUIZ), t("for Professor Oak's quiz"), true)
  return { text: t(right ? 'Right: against {type} Pokémon, {answer} is super effective!' : 'Not quite: against {type} Pokémon, {answer} is super effective.', answerWords(saved.type, saved.answer)) }
}

// His row for the quiz: the question and the types to pick, or the answer; null for other news
const TOLD = {
  right: 'Correct! Against {type} Pokémon, {answer} is super effective. Here, a berry for a sharp mind.',
  wrong: "Ah, not quite! Against {type} Pokémon, {answer} is super effective. You'll get the next one.",
  missed: 'Last time\'s type quiz? Against {type} Pokémon, {answer} is super effective!',
}
export function typeQuizNewsOf(news) {
  if (news.startsWith(TYPE_QUIZ_ANSWER)) {
    const [type, answer, how] = news.slice(TYPE_QUIZ_ANSWER.length).split(':')
    if (!ALL_TYPES.includes(type) || !ALL_TYPES.includes(answer) || !Object.hasOwn(TOLD, how)) return null
    return { cozy: false, show: null, says: t(TOLD[how], answerWords(type, answer)) }
  }
  if (!news.startsWith(TYPE_QUIZ)) return null
  const [type, list] = news.slice(TYPE_QUIZ.length).split(':')
  const choices = (list ?? '').split(',').filter((key) => ALL_TYPES.includes(key))
  if (!ALL_TYPES.includes(type) || choices.length !== CHOICES) return null
  const how = bySurface('Pick it below.', '/pokemon guess <type> answers: {types}.')
  return {
    cozy: false,
    show: null,
    says: t('Type quiz! Which type is super effective against {type} Pokémon?', { type: typeName(type, 'of') }) + ' ' + t(how, { types: choices.map((key) => typeName(key)).join(', ') }),
    choices: choices.map((key) => ({ key: 'oak-typequiz:' + key, label: typeName(key) })),
  }
}
