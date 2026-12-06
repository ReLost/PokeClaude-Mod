// Who's that Pokémon? Once a week Professor Oak shows a mon's silhouette in his row and five
// names to pick from: a right guess gets a berry and his praise, and either way he shows who it
// was; a guess not made by the next day, he shows it then. The mon is one the Pokédex has seen,
// so it's fair, once five are, and the week picks it and the names, the same in every session.
// Each answered turn counts toward it under oakQuiz as { week, turns, mon, choices, asked,
// answered, revealed }, the turn quizTurn names asking it, by one session. Cozy mode sets it
// aside.

import { BERRY_ITEMS } from '../garden.js'
import { DEX, dexKey, isCaught } from '../dex.js'
import { MON_TYPES } from '../types.js'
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
import { claimed, claimedAsRead } from './saving.js'
import { turnsToward } from './turnsteps.js'
import { t, typeName } from '../i18n.js'
import { DEBUG_KEY, DEX_KEY, OAK_NEWS_KEY, OAK_QUIZ_CLAIM_KEY, OAK_QUIZ_KEY, QUIZ_SHELF_KEY } from '../storekeys.js'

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
  const h = hashOf(week)
  const mon = pool[h % pool.length]
  return { mon, choices: choicesAround(mon, drawn.filter((key) => key !== mon), CHOICES, h) }
}
// The answer among count - 1 others drawn by the hash h, at a place of h's, the same for the same h;
// the type quiz's too
export function choicesAround(answer, others, count, h) {
  const picks = []
  let next = h
  while (picks.length < count - 1) {
    next = (next * 7 + 13) % 100003
    const pick = others[next % others.length]
    if (!picks.includes(pick)) picks.push(pick)
  }
  const at = h % count
  return [...picks.slice(0, at), answer, ...picks.slice(at)]
}

const quizStateOf = (saved, week) => (saved && saved.week === week ? saved : { week })
// A quiz left unanswered is told once a day has gone since it was asked, on another day; one saved
// before the time it was asked was kept, the next day; the type quiz's too
const DAY_MS = 24 * 60 * 60 * 1000
// A quiz of a week before week asked and neither answered nor told yet; the type quiz's too
export const unrevealedBefore = (saved, week) => Boolean(saved?.asked) && saved.week !== week && !saved.answered && !saved.revealed
export const overdue = (saved, today) => saved.asked !== today && !(Number.isFinite(saved.askedAt) && S.nowMs - saved.askedAt < DAY_MS)
// Whether the quiz under key is asked for the week already, as another session may have asked it;
// the type quiz's too
export async function askedIn($, key, week) {
  const saved = await $.store.get(key)
  return saved?.week === week && Boolean(saved.asked)
}

// Each week's mon once shown, guessed right or not, kept under quizShelf as { week, mon, right }
// for the shelf in Professor Oak's Lab, once a week
export const quizShelfOf = (saved) =>
  Array.isArray(saved) ? saved.filter((q) => q && typeof q.week === 'string' && typeof q.mon === 'string' && Object.hasOwn(SPRITES, q.mon)).map((q) => ({ week: q.week, mon: q.mon, right: q.right === true })) : []
// A week once on it, a right guess made meanwhile, as in another session, still marks it; a quiz
// /pokemon quiz asked as a try-out stays off it
async function shelve($, quiz, right) {
  if (quiz.tried || typeof quiz.week !== 'string' || !Object.hasOwn(SPRITES, quiz.mon)) return
  await shelveWeek($, QUIZ_SHELF_KEY, { week: quiz.week, mon: quiz.mon, right }, quizShelfOf)
}
// A week's entry put on the shelf kept under key, as shelfOf reads it, once; a right guess made
// meanwhile still marks it; the type quiz's too
export async function shelveWeek($, key, entry, shelfOf) {
  const shelf = shelfOf(await $.store.get(key))
  const kept = shelf.find((q) => q.week === entry.week)
  if (!kept) await $.store.set(key, [...shelf, entry])
  else if (entry.right && !kept.right) await $.store.set(key, shelf.map((q) => (q === kept ? { ...q, right: true } : q)))
}

export async function weeklyQuiz($) {
  if (S.choosing || S.cozy || !isOpen('collection')) return
  const today = dayKey(S.nowMs)
  const saved = await $.store.get(OAK_QUIZ_KEY)
  // A guess not made by the next day, or by the week's end, is shown
  if (saved?.asked && overdue(saved, today) && !saved.answered && !saved.revealed && (await claimedAsRead($, OAK_QUIZ_CLAIM_KEY, OAK_QUIZ_KEY, saved))) await revealMissed($, saved)
  // A quiz answered or shown before the shelf kept them goes on it
  if (saved?.asked && (saved.answered || saved.revealed)) await shelve($, saved, saved.answered === 'right')
  const week = weekOf(today)
  const quiz = quizStateOf(saved, week)
  // Last week's, asked late and not a day old yet, waits to be told before this week's count
  // begins over it, as the count is kept in its place
  if (quiz.asked || unrevealedBefore(saved, week)) return
  const { turns, due, record } = await turnsToward($, OAK_QUIZ_KEY, quiz, 'week', week, quizTurn(week))
  if (!due || !(await claimed($, OAK_QUIZ_CLAIM_KEY)) || (await askedIn($, OAK_QUIZ_KEY, week))) return
  const dex = await $.store.get(DEX_KEY)
  const { mon, choices } = quizOf(week, dex && typeof dex === 'object' ? dex : {})
  await $.store.set(OAK_QUIZ_KEY, { ...record, turns, mon, choices, asked: today, askedAt: S.nowMs })
  await oakTells($, QUIZ + mon + ':' + choices.join(','))
}

// A quiz not answered, told: on the shelf, its news dropped, and who it was in his row
async function revealMissed($, saved) {
  await $.store.set(OAK_QUIZ_KEY, { ...saved, revealed: true })
  await shelve($, saved, false)
  await dropNews($, QUIZ)
  await oakTells($, QUIZ_ANSWER + saved.mon + ':missed')
}

// /pokemon quiz, debug: Oak asks now, a mon picked afresh, as this week's quiz, answered as one
export async function quizCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: "Professor Oak's quiz is set aside in Cozy mode." }
  const today = dayKey(S.nowMs)
  const week = weekOf(today)
  const dex = await $.store.get(DEX_KEY)
  const { mon, choices } = quizOf(week + '#' + S.tick, dex && typeof dex === 'object' ? dex : {})
  await dropNews($, QUIZ)
  await $.store.set(OAK_QUIZ_KEY, { week, turns: quizTurn(week), mon, choices, asked: today, tried: true })
  await oakTells($, QUIZ + mon + ':' + choices.join(','))
  return { text: "Professor Oak asks Who's that Pokémon? now, in his row." }
}

// A quiz's news, the news starting with prefix, taken off his queue, asked or shown, so it never
// shows again
export async function dropNews($, prefix) {
  await oakInTurn(async () => {
    const waiting = await $.store.get(OAK_NEWS_KEY)
    if (!Array.isArray(waiting)) return
    S.oakNews = waiting.filter((news) => typeof news !== 'string' || !news.startsWith(prefix))
    await $.store.set(OAK_NEWS_KEY, S.oakNews)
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
  const saved = await $.store.get(OAK_QUIZ_KEY)
  if (!saved?.asked || saved.answered || saved.revealed) return { text: t("Professor Oak has no Who's that Pokémon? waiting for you now.") }
  const guess = String(pick).toLowerCase()
  const named = saved.choices.find((key) => key === guess || displayName(key).toLowerCase() === guess)
  if (!named) return { text: t('Pick one of the names Professor Oak gave: {names}.', { names: saved.choices.map(displayName).join(', ') }) }
  if (!(await claimedAsRead($, OAK_QUIZ_CLAIM_KEY, OAK_QUIZ_KEY, saved))) return { text: t("Professor Oak has no Who's that Pokémon? waiting for you now.") }
  const right = named === saved.mon
  await $.store.set(OAK_QUIZ_KEY, { ...saved, answered: right ? 'right' : 'wrong' })
  await shelve($, saved, right)
  await dropNews($, QUIZ)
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
  return {
    cozy: false,
    show: null,
    // A terminal shows no shadow, so it hears the mon's types instead
    says: t(bySurface("Who's that Pokémon? Look at this shadow!", "Who's that Pokémon? A hint: it's {types} type."), { types: (MON_TYPES[dexKey(mon)] ?? ['Normal']).map((type) => typeName(type, 'word')).join('/') }) + ' ' + t(how, { names: choices.map(displayName).join(', ') }),
    picture: { mon, silhouette: true },
    choices: choices.map((key) => ({ key: 'oak-quiz:' + key, label: displayName(key) })),
  }
}
