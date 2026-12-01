// Who's that Pokémon? Once a week Professor Oak shows a mon's silhouette in his row and five
// names to pick from: a right guess gets a berry and his praise, and either way he shows who it
// was; a guess not made by the next day, he shows it then. The mon is one the Pokédex has seen,
// so it's fair, once five are, and the week picks it and the names, the same in every session.
// Each answered turn counts toward it under oakQuiz as { week, turns, mon, choices, asked,
// answered, revealed }, the turn quizTurn names asking it, by one session. Cozy mode sets it
// aside.

import { BERRY_ITEMS } from '../garden.js'
import { DEX, isCaught } from '../dex.js'
import { dayKey } from '../journal.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { SPRITES } from '../frames.js'
import { bySurface } from '../surface.js'
import { cozyAside } from '../modes.js'
import { isOpen } from '../trainerlevel.js'
import { weekOf } from '../weekly.js'
import { hashBy } from '../periods.js'
import { giveOrOwe } from './bag.js'
import { oakInTurn, oakTells } from './guide.js'
import { claimed } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { t } from '../i18n.js'

export const QUIZ = 'quiz:'
export const QUIZ_ANSWER = 'quiz-answer:'
const CHOICES = 5

const SEED = 13
const hashOf = (week) => hashBy(week, SEED)
// The answered turn of the week Oak asks on: the 11th to the 15th, after his week's call and
// your rival's letter
export const quizTurn = (week) => 11 + (hashOf(week) % 5)

// The berry a right guess gets, by the week, so it isn't the same one every time
export const berryFor = (week) => BERRY_ITEMS[hashOf(week) % BERRY_ITEMS.length]

// The week's mon and its five names, in the order shown: one seen in the Pokédex once five are,
// else any drawn, and four other kinds
export function quizOf(week, dex) {
  const drawn = DEX.filter((key) => SPRITES[key])
  const seen = drawn.filter((key) => dex?.[key])
  const pool = seen.length >= CHOICES ? seen : drawn
  let h = hashOf(week)
  const mon = pool[h % pool.length]
  const others = drawn.filter((key) => key !== mon)
  const picks = []
  while (picks.length < CHOICES - 1) {
    h = (h * 7 + 13) % 100003
    const key = others[h % others.length]
    if (!picks.includes(key)) picks.push(key)
  }
  const at = hashOf(week) % CHOICES
  return { mon, choices: [...picks.slice(0, at), mon, ...picks.slice(at)] }
}

const quizStateOf = (saved, week) => (saved && saved.week === week ? saved : { week })

// Each week's mon once shown, guessed right or not, kept under quizShelf as { week, mon, right }
// for the shelf in Professor Oak's Lab, once a week
export const quizShelfOf = (saved) =>
  Array.isArray(saved) ? saved.filter((q) => q && typeof q.week === 'string' && typeof q.mon === 'string' && Object.hasOwn(SPRITES, q.mon)).map((q) => ({ week: q.week, mon: q.mon, right: q.right === true })) : []
// A week once on it, a right guess made meanwhile, as in another session, still marks it; a quiz
// /pokemon quiz asked as a try-out stays off it
async function shelve($, quiz, right) {
  if (quiz.tried || typeof quiz.week !== 'string' || !Object.hasOwn(SPRITES, quiz.mon)) return
  const shelf = quizShelfOf(await $.store.get('quizShelf'))
  const kept = shelf.find((q) => q.week === quiz.week)
  if (!kept) await $.store.set('quizShelf', [...shelf, { week: quiz.week, mon: quiz.mon, right }])
  else if (right && !kept.right) await $.store.set('quizShelf', shelf.map((q) => (q === kept ? { ...q, right } : q)))
}

export async function weeklyQuiz($) {
  if (S.choosing || S.cozy || !isOpen('collection')) return
  const today = dayKey(S.nowMs)
  const saved = await $.store.get('oakQuiz')
  // A guess not made by the next day, or by the week's end, is shown
  if (saved?.asked && saved.asked !== today && !saved.answered && !saved.revealed && (await claimed($, 'oakQuizClaim'))) {
    await $.store.set('oakQuiz', { ...saved, revealed: true })
    await shelve($, saved, false)
    await dropQuizNews($)
    await oakTells($, QUIZ_ANSWER + saved.mon + ':missed')
  }
  // A quiz answered or shown before the shelf kept them goes on it
  if (saved?.asked && (saved.answered || saved.revealed)) await shelve($, saved, saved.answered === 'right')
  const week = weekOf(today)
  const quiz = quizStateOf(saved, week)
  if (quiz.asked) return
  const { turns, due, record } = await turnsToward($, 'oakQuiz', quiz, 'week', week, quizTurn(week))
  if (!due || !(await claimed($, 'oakQuizClaim'))) return
  const dex = await $.store.get('dex')
  const { mon, choices } = quizOf(week, dex && typeof dex === 'object' ? dex : {})
  await $.store.set('oakQuiz', { ...record, turns, mon, choices, asked: today })
  await oakTells($, QUIZ + mon + ':' + choices.join(','))
}

// /pokemon quiz, debug: Oak asks now, a mon picked afresh, as this week's quiz, answered as one
export async function quizCommand($) {
  if ((await $.store.get('debug')) !== true) return null
  if (S.cozy) return { text: "Professor Oak's quiz is set aside in Cozy mode." }
  const today = dayKey(S.nowMs)
  const week = weekOf(today)
  const dex = await $.store.get('dex')
  const { mon, choices } = quizOf(week + '#' + S.tick, dex && typeof dex === 'object' ? dex : {})
  await dropQuizNews($)
  await $.store.set('oakQuiz', { week, turns: quizTurn(week), mon, choices, asked: today, tried: true })
  await oakTells($, QUIZ + mon + ':' + choices.join(','))
  return { text: "Professor Oak asks Who's that Pokémon? now, in his row." }
}

// The quiz's news taken off his queue, asked or shown, so it never shows again
async function dropQuizNews($) {
  await oakInTurn(async () => {
    const waiting = await $.store.get('oakNews')
    if (!Array.isArray(waiting)) return
    S.oakNews = waiting.filter((news) => typeof news !== 'string' || !news.startsWith(QUIZ))
    await $.store.set('oakNews', S.oakNews)
  })
}

// A guess, from a button or /pokemon guess: right or wrong, Oak shows who it was, a berry for a
// right one; a guess with no quiz on, or after one, is answered so
// Two presses at once are one answer
let answering = null
export function answerQuiz($, pick) {
  answering ??= answerNow($, pick).finally(() => (answering = null))
  return answering
}
async function answerNow($, pick) {
  if (S.cozy) return cozyAside("Professor Oak's quiz", 'is')
  const saved = await $.store.get('oakQuiz')
  if (!saved?.asked || saved.answered || saved.revealed) return { text: t("Professor Oak has no Who's that Pokémon? waiting for you now.") }
  const guess = String(pick).toLowerCase()
  const named = saved.choices.find((key) => key === guess || displayName(key).toLowerCase() === guess)
  if (!named) return { text: t('Pick one of the names Professor Oak gave: {names}.', { names: saved.choices.map(displayName).join(', ') }) }
  const right = named === saved.mon
  await $.store.set('oakQuiz', { ...saved, answered: right ? 'right' : 'wrong' })
  await shelve($, saved, right)
  await dropQuizNews($)
  await oakTells($, QUIZ_ANSWER + saved.mon + ':' + (right ? 'right' : 'wrong'))
  if (right) await giveOrOwe($, berryFor(saved.week), t("for Professor Oak's quiz"), true)
  return { text: right ? t("Right, it's {mon}!", { mon: displayName(saved.mon) }) : t("Not quite: it's {mon}.", { mon: displayName(saved.mon) }) }
}

// His row for the quiz: the silhouette and the names, or who it was; null for other news
export function quizNewsOf(news) {
  if (news.startsWith(QUIZ_ANSWER)) {
    const [mon, how] = news.slice(QUIZ_ANSWER.length).split(':')
    if (!SPRITES[mon]) return null
    const words = { right: "Correct! It's {mon}! Here, a berry for a sharp eye.", wrong: "Ah, not quite! It's {mon}. You'll get the next one.", missed: "Last time's Who's that Pokémon? It was {mon}!" }[how]
    return words ? { cozy: false, show: null, says: t(words, { mon: displayName(mon) }), picture: { mon, silhouette: false } } : null
  }
  if (!news.startsWith(QUIZ)) return null
  const [mon, list] = news.slice(QUIZ.length).split(':')
  const choices = (list ?? '').split(',').filter((key) => SPRITES[key])
  if (!SPRITES[mon] || choices.length !== CHOICES) return null
  const how = bySurface('Pick its name below.', '/pokemon guess <name> answers: {names}.')
  return { cozy: false, show: null, says: t("Who's that Pokémon? Look at this shadow!") + ' ' + t(how, { names: choices.map(displayName).join(', ') }), picture: { mon, silhouette: true }, choices }
}
