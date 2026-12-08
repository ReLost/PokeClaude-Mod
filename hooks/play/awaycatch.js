// What Auto catch caught out of your sight, Professor Oak telling it as you come back. A catch is
// out of sight while the mon's pane is open but another tab is shown, the desktop gone with it, or
// after AWAY_MS with no prompt of yours, no /pokemon command, no typing, and no press: the app
// never says whether its window has the focus. You're back once neither holds, the catches kept
// till then told in one word, a shiny marked, a kind new to the Pokédex too, and added to his word
// of them still waiting. Being
// seen is shared across sessions, as you are one at the keys. Cozy mode, where Auto catch is on
// from the start, leaves it be.

import { TICK_MS } from '../constants.js'
import { andList, displayName } from '../names.js'
import { S } from '../state.js'
import { bySurface } from '../surface.js'
import { oakNewsOf, oakTellsAnew } from './guide.js'
import { logOnce } from './errors.js'
import { t } from '../i18n.js'
import { PANE_ID } from './paneids.js'
import { AWAY_CATCHES_KEY, OAK_NEWS_KEY, YOU_SEEN_AT_KEY } from '../storekeys.js'

const AWAY_MS = 10 * 60 * 1000
// Checked every few seconds while this session kept a catch, so its word comes as you're back,
// and once a minute for those another session kept
const SOON_TICKS = 5000 / TICK_MS
const CHECK_TICKS = 60000 / TICK_MS
export const AWAY_CAUGHT_NEWS = 'awaycaught:'
// A shiny's mark after its name, as kept and in Oak's word, and a kind's first catch's after it
const SHINY = '*'
const NEW = '+'
// Where a prompt is yours: typed at the keys, sent from the desktop app, which hosts the session
// as the Agent SDK does, or over Remote Control; but not one the desktop app sends by itself, a
// session's or a check's event, which comes as the SDK's too, its words in a tag of its own
const YOUR_PROMPTS = ['composer', 'sdk', 'bridge']
const APP_EVENT = /^\s*<[a-z][\w-]*[\s>]/
export const yourPrompt = (e) => YOUR_PROMPTS.includes(e.origin?.kind) && !(e.origin.kind === 'sdk' && APP_EVENT.test(e.text ?? ''))
// When you were last seen in any session, written at most every SHARE_MS
const SHARE_MS = 60 * 1000
let sharedAt = -Infinity

// You at the keys: a prompt you sent, a command, typing, or a press
export function sawYou($) {
  S.youSeenTick = S.tick
  if (S.nowMs - sharedAt < SHARE_MS) return
  sharedAt = S.nowMs
  $.store.set(YOU_SEEN_AT_KEY, S.nowMs).catch((err) => logOnce($, err))
}

// Away: unseen for AWAY_MS here and in every other session, or the mon's pane behind another tab
async function outOfSight($) {
  const seen = await $.store.get(YOU_SEEN_AT_KEY)
  const seenElsewhere = typeof seen === 'number' && S.nowMs - seen < AWAY_MS
  if ((S.tick - S.youSeenTick) * TICK_MS >= AWAY_MS && !seenElsewhere) return true
  const pane = (await $.ui.panes().catch(() => [])).find((p) => p.id === PANE_ID)
  return Boolean(pane && !pane.isShown)
}

const catchesOf = (saved) => (Array.isArray(saved) ? saved.filter((mon) => typeof mon === 'string') : [])
const caughtIn = (news) => news.slice(AWAY_CAUGHT_NEWS.length).split(',').filter(Boolean)

// The catches kept changed one change at a time in this session, so a catch and a telling never
// cross; one session's telling takes off only what it told, so a catch another kept meanwhile stays
let awayWrites = Promise.resolve()
function inTurn(change) {
  const done = awayWrites.then(change)
  awayWrites = done.catch(() => {})
  return done
}
let keptHere = false
// A check still running, as on a desktop slow to answer, is left to finish, none queued behind it
let checking = false

// A mon Auto catch caught, kept to tell while you're away, shiny or not, its kind's first catch or not
export function keepAwayCatch($, mon, shiny = false, first = false) {
  return inTurn(async () => {
    if (S.cozy || !(await outOfSight($))) return
    keptHere = true
    await $.store.set(AWAY_CATCHES_KEY, [...catchesOf(await $.store.get(AWAY_CATCHES_KEY)), mon + (shiny ? SHINY : '') + (first ? NEW : '')])
  })
}

// You back with catches kept, Oak tells them, with any of his word of them still waiting, and
// only then are they taken off
export function stepAwayCatches($) {
  if (S.tick % (keptHere ? SOON_TICKS : CHECK_TICKS) !== 0 || S.cozy || S.choosing || checking) return Promise.resolve()
  checking = true
  return inTurn(async () => {
    const kept = catchesOf(await $.store.get(AWAY_CATCHES_KEY))
    if (kept.length === 0) {
      keptHere = false
      return
    }
    if (await outOfSight($)) return
    // His notes keep the catches new to this word alone, those waiting noted when first told
    const waiting = oakNewsOf(await $.store.get(OAK_NEWS_KEY)).filter((news) => typeof news === 'string' && news.startsWith(AWAY_CAUGHT_NEWS))
    const news = AWAY_CAUGHT_NEWS + [...waiting.flatMap(caughtIn), ...kept].join(',')
    await oakTellsAnew($, news, (told) => told.startsWith(AWAY_CAUGHT_NEWS), AWAY_CAUGHT_NEWS + kept.join(','))
    const left = catchesOf(await $.store.get(AWAY_CATCHES_KEY))
    for (const mon of kept) {
      const at = left.indexOf(mon)
      if (at >= 0) left.splice(at, 1)
    }
    if (left.length > 0) await $.store.set(AWAY_CATCHES_KEY, left)
    else await $.store.delete(AWAY_CATCHES_KEY)
    keptHere = left.length > 0
  }).finally(() => {
    checking = false
  })
}

// Oak's word of them, each kind once with how many, a shiny marked, a kind new to the Pokédex
// marked 🆕 at its first, and the Box a button away
export function awayCaughtNewsOf(news) {
  const mons = caughtIn(news)
  if (mons.length === 0) return null
  const counts = new Map()
  const fresh = new Set()
  for (const kept of mons) {
    const mon = kept.endsWith(NEW) ? kept.slice(0, -NEW.length) : kept
    counts.set(mon, (counts.get(mon) ?? 0) + 1)
    if (mon !== kept) fresh.add(mon.endsWith(SHINY) ? mon.slice(0, -SHINY.length) : mon)
  }
  const told = new Set()
  const nameOf = (mon) => {
    const kind = mon.endsWith(SHINY) ? mon.slice(0, -SHINY.length) : mon
    const marks = (mon === kind ? '' : ' ✨') + (fresh.has(kind) && !told.has(kind) ? ' 🆕' : '')
    told.add(kind)
    return displayName(kind) + marks
  }
  const named = andList([...counts].map(([mon, n]) => nameOf(mon) + (n > 1 ? ' ×' + n : '')))
  const says = bySurface('While you were away, Auto catch caught {mons}. They wait in your Box.', 'While you were away, Auto catch caught {mons}. /pokemon box lists them.')
  return { cozy: false, show: { key: 'open-box', label: '📦 Open the Box' }, says: t(says, { mons: named }) + (fresh.size > 0 ? ' ' + t('🆕 marks a kind new to your Pokédex.') : '') }
}
