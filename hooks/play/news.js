// The What's new tab opening by itself, once after each update with something to tell, on
// the desktop and in front; in a terminal's session, and in Cozy mode, which asks nothing of
// you, a toast telling the update's first item

import { compareVersions, isVersion, LATEST_NEWS, NEWS } from '../news.js'
import { S } from '../state.js'
import { openNewsPane } from './panes.js'
import { toast } from './toasts.js'
import { inTerminal } from '../surface.js'
import { t } from '../i18n.js'

// Whether an update's news is due, marked told as it is, once per update as last saved by any
// session. A save still choosing its partner, to which everything is new, hears of none.
async function newsDue($) {
  const seen = await $.store.get('newsSeen')
  if (typeof seen === 'string' && compareVersions(seen, LATEST_NEWS) >= 0) {
    // Told already, maybe by a session that started with this one: its version before taken
    const before = await $.store.get('newsBefore')
    S.newsBefore = isVersion(before) ? before : null
    return false
  }
  if (isVersion(seen)) await $.store.set('newsBefore', (S.newsBefore = await versionBefore($, seen)))
  await $.store.set('newsSeen', LATEST_NEWS)
  return !S.choosing
}

// The version you had before this update: the one last run, which may have brought no news of
// its own, else the news last seen
async function versionBefore($, seen) {
  const ran = await $.store.get('versionBefore')
  return isVersion(ran) && compareVersions(ran, seen) > 0 && compareVersions(ran, LATEST_NEWS) < 0 ? ran : seen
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
  if (await newsDue($)) toast($, t('PokéClaude Mod {version}: {first} /pokemon news for more.', { version: LATEST_NEWS, first: t(NEWS[0].items[0]) }))
}
