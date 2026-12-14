// The What's new tab opening by itself, once after each update with something to tell, on
// the desktop and in front; in a terminal's session, and in Cozy mode, which asks nothing of
// you, a toast telling the update's first item

import { modVersion } from '../backups.js'
import { compareVersions, isVersion, LATEST_NEWS, NEWS } from '../news.js'
import { S } from '../state.js'
import { openNewsPane, panesChanged } from './panes.js'
import { toast } from './toasts.js'
import { bySurface, inTerminal } from '../surface.js'
import { t } from '../i18n.js'
import { NEWS_BEFORE_KEY, NEWS_SEEN_KEY, NEWS_TOLD_KEY, VERSION_BEFORE_KEY } from '../storekeys.js'

// The newest news of the mod running: the top of NEWS, never past the version it says it is, as
// news written ahead of its release would be, so it's marked seen only once that version runs
async function newsTop($) {
  const own = await modVersion($).catch(() => null)
  return isVersion(own) && compareVersions(LATEST_NEWS, own) > 0 ? own : LATEST_NEWS
}

// Whether an update's news is due, marked told as it is, once per update as last saved by any
// session. A save still choosing its partner, to which everything is new, hears of none.
async function newsDue($) {
  const top = await newsTop($)
  // One seen past this version, as a later build run and gone back from leaves, is this one, so
  // the next update's news is told rather than taken for seen
  const ahead = await $.store.get(NEWS_SEEN_KEY)
  if (isVersion(ahead) && compareVersions(ahead, top) > 0) await $.store.set(NEWS_SEEN_KEY, top)
  const seen = await $.store.get(NEWS_SEEN_KEY)
  // Told for this version already, though an older session open set the news seen back to its own
  if ((typeof seen === 'string' && compareVersions(seen, top) >= 0) || (await $.store.get(NEWS_TOLD_KEY)) === top) {
    // Told already, maybe by a session that started with this one: its version before taken
    const before = await $.store.get(NEWS_BEFORE_KEY)
    S.newsBefore = isVersion(before) ? before : null
    return false
  }
  if (isVersion(seen)) {
    await $.store.set(NEWS_BEFORE_KEY, (S.newsBefore = await versionBefore($, seen, top)))
    // Its gold line moved, What's new held as drawn is drawn again
    panesChanged()
  }
  await $.store.set(NEWS_SEEN_KEY, top)
  await $.store.set(NEWS_TOLD_KEY, top)
  return !S.choosing
}

// The version you had before this update: the one last run, which may have brought no news of
// its own, else the news last seen
async function versionBefore($, seen, top) {
  const ran = await $.store.get(VERSION_BEFORE_KEY)
  return isVersion(ran) && compareVersions(ran, seen) > 0 && compareVersions(ran, top) < 0 ? ran : seen
}

async function openNewsOnce($) {
  if (await newsDue($)) await openNewsPane($, true)
}

// As the session starts, with the desktop there to show it; a save choosing its partner marks
// the update told in a terminal's session too, never in one nobody sees
export async function newsOnDesktop($) {
  if ((await $.session.surfaces()).includes('desktop')) await newsForDesktop($)
  else if (S.choosing && inTerminal()) await newsDue($)
}

// The desktop there, as it starts or joins the session: the tab, or in Cozy mode the toast
export async function newsForDesktop($) {
  if (S.cozy) await newsInToast($)
  else await openNewsOnce($)
}

// A terminal's session, settled with no desktop to open the tab in, hears of an update in a toast
export async function newsInTerminal($) {
  await newsInToast($)
}
async function newsInToast($) {
  if (!(await newsDue($))) return
  const top = await newsTop($)
  const entry = NEWS.find((news) => compareVersions(news.version, top) <= 0) ?? NEWS[0]
  toast($, t(bySurface("PokéClaude Mod {version}: {first} What's new has more.", 'PokéClaude Mod {version}: {first} /pokemon news for more.'), { version: entry.version, first: firstSentence(t(entry.items[0])) }))
}
// A news item's first sentence, all a toast has room for: it ends at . ! or ? before a capital,
// though not at an abbreviation, an initial like the S.S.'s or one like Lv. or Mt.
const SENTENCE_END = /(?<!(?:\b[A-Z]|\bLv|\bLt|\bMt|\bProf|\bDr|\bSt|\bNo|\bnp|\bm\.in|\bwz)\.)(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ"“„(])/u
const firstSentence = (text) => text.split(SENTENCE_END)[0]
