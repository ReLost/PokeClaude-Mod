// Professor Elm's mysterious Egg, a word from the region to the west before Johto comes: once a
// save, the first day after you enter the Hall of Fame, or in Cozy mode, which has no League,
// ELM_COZY_DAYS days into your journey. Inside is a Togepi. Cozy mode sets Eggs aside, so there
// it hatches as it comes, Togepi joining the box. It waits for Togepi's picture to be fetched,
// so it never hatches a stand-in, and is saved as given under elmEgg, so it comes once.

import { TICK_MS } from '../constants.js'
import { giftEgg } from '../egg.js'
import { dayKey } from '../journal.js'
import { S } from '../state.js'
import { keepCaught } from './battling.js'
import { logOnce } from './errors.js'
import { fetchedSprite } from './fetching.js'
import { givenEgg, hatchTold } from './hatching.js'
import { isChampion } from './league.js'
import { restoreSettled } from './saving.js'
import { markId } from './sessions.js'
import { t } from '../i18n.js'

const ELM_MON = 'togepi'
const ELM_COZY_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000
const CHECK_TICKS = 60000 / TICK_MS

// Whether the Egg is due on the day of ms, as the save stands: fame its Hall of Fame entries,
// journeyStart the day the journey began
export function elmEggDue(ms, { cozy, fame, journeyStart }) {
  if (cozy) return Number.isFinite(journeyStart) && Math.floor((ms - journeyStart) / DAY_MS) >= ELM_COZY_DAYS
  return fame.length > 0 && dayKey(ms) > dayKey(fame[0].at)
}

// Togepi's Egg carried or waiting in line
async function elmEggKept($) {
  const waiting = await $.store.get('eggsWaiting')
  return (await $.store.get('egg'))?.mon === ELM_MON || (Array.isArray(waiting) && waiting.some((egg) => egg?.mon === ELM_MON))
}

// Once a minute, whether a day turned, or the mode or the Hall of Fame changed, since the last
// look, and if so whether the Egg is due
let checkedOn = null
export function stepElm($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  const today = [dayKey(S.nowMs), S.cozy, isChampion()].join(' ')
  if (today === checkedOn) return
  checkedOn = today
  sendElmEgg($).catch((err) => logOnce($, err))
}

// Elm's mark, as only a send writes it: what else a save holds there sends nothing to stop
const elmSent = (mark) => typeof mark?.at === 'number'
async function sendElmEgg($) {
  if (elmSent(await $.store.get('elmEgg'))) return
  const due = elmEggDue(S.nowMs, { cozy: S.cozy, fame: isChampion() ? S.league.fame : [], journeyStart: await $.store.get('journeyStart') })
  // Offline the picture can't come, so the next day, or the next session, looks again
  if (!due || !(await fetchedSprite($, ELM_MON, true))) return
  // A restore writing the save back is waited out, looked at again in a minute; another session
  // may have sent it while the picture came, so it's looked for again just before the mark, and
  // of two sessions marking at once, the one whose mark stands sends it
  if (!(await restoreSettled($))) {
    checkedOn = null
    return
  }
  const me = await markId($)
  if (elmSent(await $.store.get('elmEgg'))) return
  await $.store.set('elmEgg', { at: S.nowMs, by: me })
  if ((await $.store.get('elmEgg'))?.by !== me) return
  const dex = await $.store.get('dex')
  const egg = giftEgg([ELM_MON], dex && typeof dex === 'object' ? dex : {}, Math.random)
  const word = t('Professor Elm of New Bark Town, in a region to the west, sent you a mysterious Egg, as Professor Oak told him you would look after it well.')
  if (!S.cozy) {
    try {
      await givenEgg($, egg, word)
    } finally {
      // An Egg that didn't reach the save, a restore under way or a write failing, goes again,
      // the mark let go
      if (!(await elmEggKept($)) && (await $.store.get('elmEgg'))?.by === me) await $.store.delete('elmEgg')
    }
    return
  }
  let kept
  try {
    kept = await keepCaught($, egg)
  } catch (err) {
    await $.store.delete('elmEgg')
    throw err
  }
  await hatchTold($, egg, kept, (name) => word + ' ' + t('It hatched as it came: a {name}!', { name }))
  $.ui.invalidate('ui.render')
}
