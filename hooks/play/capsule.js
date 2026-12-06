// The time capsule as it fills (capsule.js tells it): on its day, each answered turn keeps the
// moment, and each session names its topic in a short phrase at PHRASE_TURNS of its turns, asked
// of the session's own conversation with no tools; the day after, one small completion, by one
// session and apart from the turn, makes the phrases one sentence of your thought, and the mons
// caught that day are read off the Pokédex. Nothing of the prompts is kept, only the phrases till
// the sentence is made, then the sentence. With the capsule setting off, the day is kept with no
// phrases and no sentence.

import { capsuleOf, catchesOn, isCapsuleDay, PHRASE_TURNS, sentenceDue, withDay, withMoment, withoutPhrases, withPhrase, withSentence } from '../capsule.js'
import { dayKey } from '../journal.js'
import { placeNow } from '../routes.js'
import { levelOf } from '../records.js'
import { S } from '../state.js'
import { logOnce } from './errors.js'
import { claimed, claimOnce } from './saving.js'
import { t } from '../i18n.js'
import { CAPSULE_CLAIM_KEY, CAPSULE_KEY, CAPSULE_SENTENCE_TRY_KEY, CAPSULE_TOPICS_KEY, DEX_KEY } from '../storekeys.js'

const LANGUAGE_NAMES = { en: 'English', pl: 'Polish' }
const language = () => LANGUAGE_NAMES[S.language] ?? 'English'

// The question each session of the day answers about itself
const topicAsk = () =>
  'Answer with one short phrase alone, at most eight words, in ' + language() + ': what has this session been working on, in general? ' +
  'Name the feature, module, or kind of work if there is one. No names of companies or clients, no quotes from messages, no file paths, no code, no personal details.'
// And the one making the day's phrases one sentence
const sentenceAsk = (phrases) =>
  'These are short notes of what someone worked on during one day, one per work session:\n' +
  phrases.map((phrase) => '- ' + phrase).join('\n') +
  '\n\nWrite one sentence in ' + language() + ', first person, past tense, as their memory of the day, at most 25 words, to follow "I remember that day..."' +
  (S.language === 'pl' ? ' The speaker is ' + (S.look?.build === 'girl' ? 'a woman, so use feminine verb forms.' : 'a man, so use masculine verb forms.') : '') +
  ' Start with a lowercase letter. No names of companies or clients, no quotes. Answer with the sentence alone.'

// The capsule changed as saved now, written only for a change that isn't null
async function saveCapsule($, change) {
  const next = change(capsuleOf(await $.store.get(CAPSULE_KEY)))
  if (next !== null) await $.store.set(CAPSULE_KEY, next)
}

// The day as it stands now: where the journey is, the mon on show and its level, your trainer's
// look, and how many kinds you have caught
const momentNow = () => {
  const place = placeNow()
  return { place: place ? { name: place.name, icon: place.icon } : null, mon: S.mon, level: levelOf(S.mon), look: S.look, dexCaught: S.caughtCount }
}

// Each answered turn's end: the days before finished, and on the capsule's day the moment kept
// and, at the session's turns for it, its topic asked
export async function capsuleTurn($) {
  if (S.choosing || !S.mon) return
  const today = dayKey(S.nowMs)
  const capsule = capsuleOf(await $.store.get(CAPSULE_KEY))
  await finishDays($, capsule, today)
  if (!isCapsuleDay(capsule, today)) return
  S.capsuleTurns = { day: today, n: S.capsuleTurns?.day === today ? S.capsuleTurns.n + 1 : 1 }
  await keepMoment($, today)
  if (S.capsuleOn && PHRASE_TURNS.includes(S.capsuleTurns.n)) askTopic($, today).catch((err) => logOnce($, err))
}

// The day's record with the moment now, and, the capsule setting on, with this session's phrase
// again should another session's write have lost it, written only as either changes it
async function keepMoment($, today) {
  const mine = S.capsuleOn && S.capsulePhrase?.day === today ? S.capsulePhrase : null
  await saveCapsule($, (fresh) => {
    const before = fresh.days[today] ?? {}
    const moment = withMoment(before, momentNow())
    const record = mine ? withPhrase(moment, mine.session, mine.text) : moment
    return JSON.stringify(record) === JSON.stringify(before) ? null : withDay(fresh, today, record)
  })
}

// This session's topic asked of its own conversation, its phrase kept for the day
async function askTopic($, day) {
  const reply = await $.model.fork({ prompt: topicAsk() })
  if (!reply.isAnswered) return
  const mine = { day, session: await $.session.id(), text: reply.text }
  S.capsulePhrase = mine
  await saveCapsule($, (fresh) => (fresh.days[day] ? withDay(fresh, day, withPhrase(fresh.days[day], mine.session, mine.text)) : null))
}

// The days kept before today finished, by one session: the mons caught read off the Pokédex
// once, and the phrases made one sentence apart from the turn while it may still be, or let go
// after. A day whose sentence this session saw tried today waits for tomorrow.
let finishing = false
const triedOn = new Map()
async function finishDays($, capsule, today) {
  const open = Object.entries(capsule.days).filter(([day, record]) => day < today && (!record.catches || (record.phrases && triedOn.get(day) !== today)))
  if (open.length === 0 || finishing || !(await claimed($, CAPSULE_CLAIM_KEY))) return
  finishing = true
  try {
    const dex = await $.store.get(DEX_KEY)
    for (const [day, record] of open) {
      const catches = record.catches ?? catchesOn(dex, day)
      await saveCapsule($, (fresh) => {
        const kept = { ...(fresh.days[day] ?? record), catches }
        const next = kept.phrases && (!S.capsuleOn || !sentenceDue(kept, day, today)) ? withoutPhrases(kept) : kept
        return JSON.stringify(next) === JSON.stringify(fresh.days[day]) ? null : withDay(fresh, day, next)
      })
      if (!S.capsuleOn || !sentenceDue(record, day, today)) continue
      triedOn.set(day, today)
      trySentence($, day, today, Object.values(record.phrases)).catch((err) => logOnce($, err))
    }
  } finally {
    finishing = false
  }
}
// A day's phrases made one sentence, tried by one session a day
async function trySentence($, day, today, phrases) {
  const tryKey = day + ' ' + today
  if (!(await claimOnce($, CAPSULE_SENTENCE_TRY_KEY, (saved) => saved?.value === tryKey, tryKey))) return
  const sentence = await sentenceOf($, phrases)
  if (!sentence) return
  await saveCapsule($, (fresh) => (fresh.days[day]?.phrases && !fresh.days[day].sentence ? withDay(fresh, day, withSentence(fresh.days[day], sentence)) : null))
}
// /pokemon capsule: whether each session of the capsule's day names its topic for its sentence
export async function capsuleCommand($) {
  S.capsuleOn = !S.capsuleOn
  await $.store.set(CAPSULE_TOPICS_KEY, S.capsuleOn)
  return {
    text: t(
      S.capsuleOn
        ? "The time capsule keeps one sentence of your day's work: each session of its day names its topic in a short phrase, and the day after they become one sentence."
        : 'The time capsule keeps its day without a sentence of your work, and asks no session about it.',
    ),
  }
}

async function sentenceOf($, phrases) {
  const reply = await $.model.complete({ model: 'haiku', prompt: sentenceAsk(phrases), maxTokens: 120 })
  return reply.isAnswered ? reply.text : null
}
