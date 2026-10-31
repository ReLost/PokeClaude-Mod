// The What's new tab opening by itself, once after each update with something to tell, on
// the desktop and in front

import { compareVersions, LATEST_NEWS } from '../news.js'
import { S } from '../state.js'
import { openNewsPane } from './panes.js'

// Once per update, as last saved by any session. A save still choosing its partner, to which
// everything is new, hears of none.
export async function openNewsOnce($) {
  const seen = await $.store.get('newsSeen')
  if (typeof seen === 'string' && compareVersions(seen, LATEST_NEWS) >= 0) return
  await $.store.set('newsSeen', LATEST_NEWS)
  if (!S.choosing) await openNewsPane($, true)
}

// As the session starts, with the desktop there to show it
export async function newsOnDesktop($) {
  if ((await $.session.surfaces()).includes('desktop')) await openNewsOnce($)
}
