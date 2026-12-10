// Professor Oak's lore quiz: once a week, from Friday, he asks in his row a question on Pokémon's
// own history, with three answers to pick: a right pick gets a berry and his praise, and either way
// he tells the answer; a pick not made by the next day, he tells it then. The week picks the
// question, LORE_QUESTIONS taken in one order of their own, each once before any comes again while
// the list stands as it is, and the order of its answers, the same in every session. Kept under
// loreQuiz as { week, from, turns, question, order, asked, answered, revealed, tried }, order the
// answers as shown, 0 the right one; each week's under loreQuizShelf as { week, question, right }
// for the Lab's shelf. A tab of the Lab's, Lv. 4 on; Cozy mode sets it aside.

import { LORE_QUESTIONS } from '../lorequestions.js'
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
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { DEBUG_KEY, LORE_QUIZ_CLAIM_KEY, LORE_QUIZ_KEY, LORE_QUIZ_SHELF_KEY, OAK_QUIZ_KEY, TYPE_QUIZ_KEY } from '../storekeys.js'

export const LORE_QUIZ = 'lorequiz:'
export const LORE_QUIZ_ANSWER = 'lorequiz-answer:'
const LETTERS = ['a', 'b', 'c']
const SEED = 41
// The days of the week before it comes, Monday to Thursday, and the answered turn from Friday it
// comes on, the 3rd to the 7th
const BEFORE_FRIDAY = 4
export const loreQuizTurn = (week) => 3 + (hashBy(week, SEED) % 5)

// The weeks counted from a Monday, the questions taken in turn in one shuffled order, so one
// comes again only after all the others
const FIRST_MONDAY = Date.UTC(2026, 0, 5)
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const IDS = Object.keys(LORE_QUESTIONS)
const ORDER = [...IDS]
for (let i = ORDER.length - 1, h = SEED; i > 0; i--) {
  h = (h * 7 + 13) % 100003
  const j = h % (i + 1)
  ;[ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]]
}
// The week's question and the order its answers are shown in, 0 the right one
export function loreQuizOf(week) {
  const [year, month, date] = week.split('-').map(Number)
  const index = Math.round((Date.UTC(year, month - 1, date) - FIRST_MONDAY) / WEEK_MS)
  const question = ORDER[((index % ORDER.length) + ORDER.length) % ORDER.length]
  return { question, order: choicesAround(0, [1, 2], LETTERS.length, hashBy(week, SEED)) }
}

const known = (id) => typeof id === 'string' && Object.hasOwn(LORE_QUESTIONS, id)
// An order of the three answers, each once
const orderOf = (list) => (Array.isArray(list) && list.length === LETTERS.length && [0, 1, 2].every((n) => list.includes(n)) ? list : null)
// A question as saved, sound enough to answer
const askedOf = (saved) => saved?.asked && known(saved.question) && orderOf(saved.order)
// An answer's words: 0 the right one, 1 and 2 the wrong ones
const answerText = (id, n) => t(n === 0 ? LORE_QUESTIONS[id].right : LORE_QUESTIONS[id].wrong[n - 1])

// Each week's question once answered or told, for the Lab's shelf
export const loreShelfOf = (saved) =>
  Array.isArray(saved) ? saved.filter((q) => q && typeof q.week === 'string' && known(q.question)).map((q) => ({ week: q.week, question: q.question, right: q.right === true })) : []
async function shelve($, quiz, right) {
  if (quiz.tried || typeof quiz.week !== 'string' || !known(quiz.question)) return
  await shelveWeek($, LORE_QUIZ_SHELF_KEY, { week: quiz.week, question: quiz.question, right }, loreShelfOf)
}
// The shelf's line for a question: it, and its answer
export const loreShelfLine = (id) => t(LORE_QUESTIONS[id].q) + ' ' + t(LORE_QUESTIONS[id].right)

const askNews = (id, order) => LORE_QUIZ + id + ':' + order.join(',')

export async function weeklyLoreQuiz($) {
  if (S.choosing || S.cozy || !isOpen('lab')) return
  const today = dayKey(S.nowMs)
  const saved = await $.store.get(LORE_QUIZ_KEY)
  // A pick not made by the next day, or by the week's end, is told
  if (missed(saved, today)) await inOrder(() => revealMissed($, today))
  const week = weekOf(today)
  const quiz = saved && saved.week === week ? saved : { week }
  // Last week's, asked late and not a day old yet, waits to be told before this week's count begins
  if (quiz.asked || (askedOf(saved) && unrevealedBefore(saved, week)) || (new Date(S.nowMs).getDay() + 6) % 7 < BEFORE_FRIDAY) return
  const { turns, due, record } = await turnsToward($, LORE_QUIZ_KEY, quiz, 'week', week, loreQuizTurn(week))
  // Another of his quizzes waiting for its answer, this one comes a turn after it's done
  if (!due || (await otherQuizWaits($)) || !(await claimed($, LORE_QUIZ_CLAIM_KEY)) || (await askedIn($, LORE_QUIZ_KEY, week))) return
  const { question, order } = loreQuizOf(week)
  await $.store.set(LORE_QUIZ_KEY, { ...record, turns, question, order, asked: today, askedAt: S.nowMs })
  await oakTells($, askNews(question, order))
}

// A quiz asked and neither answered nor told yet
const waitsOn = (saved) => Boolean(saved?.asked) && !saved.answered && !saved.revealed
const missed = (saved, today) => askedOf(saved) && waitsOn(saved) && overdue(saved, today)
// Whether Who's that Pokémon? or the type quiz is asked and waits for its answer
async function otherQuizWaits($) {
  return waitsOn(await $.store.get(OAK_QUIZ_KEY)) || waitsOn(await $.store.get(TYPE_QUIZ_KEY))
}

// The answer and a missed one's telling, one after the other in this session, so neither runs
// over the other
let quizWork = Promise.resolve()
function inOrder(work) {
  const done = quizWork.then(work)
  quizWork = done.catch(() => {})
  return done
}

// A question not answered, told, as read again in turn: on the shelf, its news dropped, and the
// answer in his row
async function revealMissed($, today) {
  const saved = await $.store.get(LORE_QUIZ_KEY)
  if (!missed(saved, today) || !(await claimedAsRead($, LORE_QUIZ_CLAIM_KEY, LORE_QUIZ_KEY, saved))) return
  await $.store.set(LORE_QUIZ_KEY, { ...saved, revealed: true })
  await shelve($, saved, false)
  await dropNews($, LORE_QUIZ)
  await oakTells($, LORE_QUIZ_ANSWER + saved.question + ':missed')
}

// /pokemon lorequiz, debug: Oak asks now, a question picked afresh, answered as this week's
export async function loreQuizCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: "Professor Oak's quiz is set aside in Cozy mode." }
  const week = weekOf(dayKey(S.nowMs))
  const question = IDS[S.tick % IDS.length]
  const order = choicesAround(0, [1, 2], LETTERS.length, S.tick)
  await dropNews($, LORE_QUIZ)
  await $.store.set(LORE_QUIZ_KEY, { week, turns: loreQuizTurn(week), question, order, asked: dayKey(S.nowMs), tried: true })
  await oakTells($, askNews(question, order))
  return { text: t('Professor Oak asks his lore quiz now, in his row.') }
}

// Whether a pick is one of the letters /pokemon guess answers with
export const namesLetter = (pick) => LETTERS.includes(pick.trim().toLowerCase())

// A pick, a letter from /pokemon guess, or from a button with its question's id, so a row left
// from a question gone answers none: right or wrong, Oak tells the answer, a berry for a right
// one; a pick with no question on, or after one, is answered so. Two presses at once are one
// answer, the second finding it answered.
export function answerLoreQuiz($, pick, question = null) {
  return inOrder(() => answerNow($, pick, question))
}
async function answerNow($, pick, question) {
  if (S.cozy) return cozyAside("Professor Oak's quiz", 'is')
  const saved = await $.store.get(LORE_QUIZ_KEY)
  const waits = askedOf(saved) && !saved.answered && !saved.revealed
  // A row left from a question gone, as another session's or a backup's may show, goes
  if (!waits) await dropNews($, LORE_QUIZ)
  else if (question !== null && question !== saved.question) await dropNews($, LORE_QUIZ + question + ':')
  if (!waits) return { text: t('Professor Oak has no lore quiz waiting for you now.') }
  if (question !== null && question !== saved.question) return { text: t("That question is over: answer the one in Professor Oak's row.") }
  const at = LETTERS.indexOf(pick.trim().toLowerCase())
  if (at < 0) return { text: t('Pick a, b or c.') }
  if (!(await claimedAsRead($, LORE_QUIZ_CLAIM_KEY, LORE_QUIZ_KEY, saved))) return { text: t('Professor Oak has no lore quiz waiting for you now.') }
  const right = saved.order[at] === 0
  await $.store.set(LORE_QUIZ_KEY, { ...saved, answered: right ? 'right' : 'wrong' })
  await shelve($, saved, right)
  await dropNews($, LORE_QUIZ)
  await oakTells($, LORE_QUIZ_ANSWER + saved.question + ':' + (right ? 'right' : 'wrong'))
  if (right) await giveOrOwe($, berryFor(saved.week + LORE_QUIZ), t("for Professor Oak's quiz"), true)
  return { text: t(right ? 'Right: {answer}!' : 'Not quite: {answer}.', { answer: answerText(saved.question, 0) }) }
}

// His row for the quiz: the question and the answers to pick, or the answer; null for other news
const TOLD = {
  right: 'Correct! {question} {answer}. Here, a berry for a sharp mind.',
  wrong: "Ah, not quite! {question} {answer}. You'll get the next one.",
  missed: "Last time's lore quiz? {question} {answer}!",
}
export function loreQuizNewsOf(news) {
  if (news.startsWith(LORE_QUIZ_ANSWER)) {
    const [id, how] = news.slice(LORE_QUIZ_ANSWER.length).split(':')
    if (!known(id) || !Object.hasOwn(TOLD, how)) return null
    return { cozy: false, show: null, says: t(TOLD[how], { question: t(LORE_QUESTIONS[id].q), answer: answerText(id, 0) }) }
  }
  if (!news.startsWith(LORE_QUIZ)) return null
  const [id, list] = news.slice(LORE_QUIZ.length).split(':')
  const order = orderOf((list ?? '').split(',').map(Number))
  if (!known(id) || !order) return null
  const choices = order.map((n, at) => LETTERS[at] + ') ' + answerText(id, n)).join('; ')
  return {
    cozy: false,
    show: null,
    says: t('Lore quiz! {question}', { question: t(LORE_QUESTIONS[id].q) }) + ' ' + bySurface(t('Pick your answer below.'), t('/pokemon guess a, b or c answers: {choices}', { choices }) + (/[.!?]$/.test(choices) ? '' : '.')),
    choices: order.map((n, at) => ({ key: 'oak-lorequiz:' + id + ':' + LETTERS[at], label: answerText(id, n) })),
  }
}
