// What one of your sessions has on its strip worth a look from the others, as the sessions tell
// each other through the store under 'elsewhere': a wild mon of a kind not caught yet, a legend,
// a shiny, or one of the story's, or a battle with a trainer. The session it's in keeps it
// fresh while it lasts and takes it away once it ends; the others show it in a quiet line of
// the Today strip while it's fresh, and tell it once in a toast, but in Cozy mode. Bugs and
// bites stay their own session's.

import { dexKey, isCaught, tierOf } from '../dex.js'
import { titled } from '../gyms.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { projectOf } from '../stories.js'
import { trainerOf } from './gyms.js'
import { alone, markId } from './sessions.js'
import { smallToast } from './toasts.js'
import { t } from '../i18n.js'
import { DEX_KEY, ELSEWHERE_KEY } from '../storekeys.js'

// How often the session it's in writes it again, and how long the others trust it after, so a
// session closed mid-battle leaves no line behind for long
const REFRESH_MS = 5 * 1000
const FRESH_MS = 15 * 1000

// Whether a wild mon that walked in here is worth telling: decided once, the Pokédex read then
async function notableWild($) {
  const wild = S.wild
  if (wild.notable !== undefined) return wild.notable
  const dex = await $.store.get(DEX_KEY)
  const notable = wild.variant === 'shiny' || tierOf(wild.mon) === 'legendary' || Boolean(wild.story || wild.spirit) || !isCaught(dex?.[dexKey(wild.key ?? wild.mon)])
  if (S.wild?.seed === wild.seed) S.wild = { ...S.wild, notable }
  return notable
}

// What this session has on its strip worth telling, or null
async function notableNow($) {
  if (S.rocketMotto) return { kind: 'trainer', name: titled(S.rocketMotto.trainer) }
  const wild = S.wild
  if (!wild || wild.phase === 'fleeing') return null
  if (wild.trainer) return { kind: 'trainer', name: titled(trainerOf(wild)) }
  if (wild.phase !== 'battle' || wild.bug || wild.fished || wild.pink || (wild.ghost && !wild.spirit)) return null
  if (!(await notableWild($))) return null
  return { kind: 'wild', name: (wild.variant === 'shiny' ? '✨ ' : '') + displayName(wild.mon), level: wild.level }
}

// This session's, written while it lasts and taken away once it ends. Another session's, still
// fresh, keeps its place, as two taking turns would each be told anew every time. Whose is by the
// session's id, the same across a reload. What is saved after it, for the read that follows.
async function shareStrip($) {
  const now = await notableNow($)
  const saved = await $.store.get(ELSEWHERE_KEY)
  const me = await markId($)
  const mine = saved?.by === me
  if (!now) {
    if (mine) await $.store.delete(ELSEWHERE_KEY)
    return mine ? null : saved
  }
  if (saved && !mine && S.nowMs - saved.at < FRESH_MS) return saved
  const same = mine && saved.kind === now.kind && saved.name === now.name
  if (same && S.nowMs - saved.at < REFRESH_MS) return saved
  const shared = { ...now, by: me, folder: projectOf(S.cwd), since: same ? saved.since : S.nowMs, at: S.nowMs }
  await $.store.set(ELSEWHERE_KEY, shared)
  return shared
}

// Another session's, read: shown while fresh, told once in a toast but in Cozy mode
// What another session shares, but for the time it last wrote it again
const sharedWithoutTime = (shared) => (shared ? JSON.stringify({ ...shared, at: null }) : null)
async function readElsewhere($, saved) {
  const other = saved && saved.by !== (await markId($)) && typeof saved.at === 'number' && S.nowMs - saved.at < FRESH_MS ? saved : null
  if (sharedWithoutTime(other) !== sharedWithoutTime(S.elsewhere)) {
    S.elsewhere = other
    S.tabsDirty.add('main')
  }
  const told = other ? other.by + ' ' + other.since : null
  if (!other || told === S.elsewhereTold) return
  S.elsewhereTold = told
  if (!S.cozy && !S.choosing) smallToast($, elsewhereWords(other))
}

// Every session's, shared and read, as the sessions sync
export async function syncElsewhere($) {
  // Alone, no session reads this one's, nor shares one, so one shown goes
  if (alone()) {
    if (S.elsewhere) {
      S.elsewhere = null
      S.tabsDirty.add('main')
    }
    return
  }
  await readElsewhere($, await shareStrip($))
}

// The words for another session's, as its line and its toast say them
export function elsewhereWords(other) {
  const folder = other.folder || '?'
  return other.kind === 'trainer'
    ? t('🔔 In another session ({folder}), a battle: {trainer}', { folder, trainer: other.name })
    : t('🔔 In another session ({folder}): a wild {mon} (Lv. {level})', { folder, mon: other.name, level: other.level })
}
