// Professor Elm's Eggs. His mysterious Egg, a word from the region to the west before Johto comes:
// once a save, the first day after you enter the Hall of Fame, or in Cozy mode, which has no
// League, ELM_COZY_DAYS days into your journey. Inside is a Togepi. It is saved as given under
// elmEgg, so it comes once. Then the two starters he kept after yours, an Egg each, with his
// call: after ELM_EGG_BADGES Johto badges, or in Cozy mode, where no gym is fought,
// ELM_EGG_DAYS days after his starter joined you, saved as sent under elmStarterEggs. Cozy mode
// sets Eggs aside, so there each hatches as it comes, joining the box.

import { TICK_MS } from '../constants.js'
import { giftEgg } from '../egg.js'
import { daysIntoJourney, ELM_STARTERS } from '../johto.js'
import { displayName } from '../names.js'
import { S } from '../state.js'
import { keepCaught } from './battling.js'
import { logOnce } from './errors.js'
import { eggKept, givenEgg, hatchTold } from './hatching.js'
import { isChampion } from './league.js'
import { claimOnce, restoreSettled } from './saving.js'
import { markId } from './sessions.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { DEX_KEY, ELM_EGG_KEY, ELM_EGGS_KEY, ELM_STARTER_KEY, JOURNEY_START_KEY } from '../storekeys.js'

const ELM_MON = 'togepi'
const ELM_COZY_DAYS = 30
const ELM_EGG_BADGES = [4, 8]
const ELM_EGG_DAYS = [30, 60]
const CHECK_TICKS = 60000 / TICK_MS

// Whether the Egg is due on the day of ms, as the save stands: fame its Hall of Fame entries,
// journeyStart the day the journey began
export function elmEggDue(ms, { cozy, fame, journeyStart }) {
  if (cozy) return daysIntoJourney(ms, journeyStart) >= ELM_COZY_DAYS
  return fame.length > 0 && dayKey(ms) > dayKey(fame[0].at)
}

// How many of his starters' Eggs are due as the save stands: badges the Johto badges won, giftAt
// when his starter joined you
export function starterEggsDue({ cozy, badges, giftAt, now }) {
  if (cozy) return ELM_EGG_DAYS.filter((days) => daysIntoJourney(now, giftAt) >= days).length
  return ELM_EGG_BADGES.filter((n) => badges >= n).length
}

// Once a minute, whether a day turned, or the mode, the Hall of Fame, or the Johto badges changed,
// since the last look, and if so whether an Egg is due, one after the other, as two given at once
// would both find no Egg carried
let checkedOn = null
export function stepElm($) {
  if (S.tick % CHECK_TICKS !== 0 || S.choosing) return
  const today = [dayKey(S.nowMs), S.cozy, isChampion(), Object.keys(S.johtoGyms).length].join(' ')
  if (today === checkedOn) return
  checkedOn = today
  sendElmEgg($)
    .catch((err) => logOnce($, err))
    .then(() => sendStarterEgg($))
    .catch((err) => logOnce($, err))
}

// Elm's mark, as only a send writes it: what else a save holds there sends nothing to stop
const elmSent = (mark) => typeof mark?.at === 'number'
async function sendElmEgg($) {
  if (elmSent(await $.store.get(ELM_EGG_KEY))) return
  const due = elmEggDue(S.nowMs, { cozy: S.cozy, fame: isChampion() ? S.league.fame : [], journeyStart: await $.store.get(JOURNEY_START_KEY) })
  if (!due) return
  // A restore writing the save back is waited out, looked at again in a minute; another session
  // may have sent it meanwhile, so it's looked for again just before the mark, and of two
  // sessions marking at once, the one whose mark stands sends it
  if (!(await restoreSettled($))) {
    checkedOn = null
    return
  }
  const me = await markId($)
  if (elmSent(await $.store.get(ELM_EGG_KEY))) return
  await $.store.set(ELM_EGG_KEY, { at: S.nowMs, by: me })
  if ((await $.store.get(ELM_EGG_KEY))?.by !== me) return
  const dex = await $.store.get(DEX_KEY)
  const egg = giftEgg([ELM_MON], dex && typeof dex === 'object' ? dex : {}, Math.random)
  const word = t('Professor Elm of New Bark Town, in a region to the west, sent you a mysterious Egg, as Professor Oak told him you would look after it well.')
  if (!S.cozy) {
    try {
      await givenEgg($, egg, word)
    } finally {
      // An Egg that didn't reach the save, a restore under way or a write failing, goes again,
      // the mark let go
      if (!(await eggKept($, ELM_MON)) && (await $.store.get(ELM_EGG_KEY))?.by === me) await $.store.delete(ELM_EGG_KEY)
    }
    return
  }
  let kept
  try {
    kept = await keepCaught($, egg)
  } catch (err) {
    await $.store.delete(ELM_EGG_KEY)
    throw err
  }
  await hatchTold($, egg, kept, (name) => word + ' ' + t('It hatched as it came: a {name}!', { name }))
  $.ui.invalidate('ui.render')
}

// The starters' Eggs sent, as saved
const starterEggsOf = (held) => (Array.isArray(held?.value) ? held.value.filter((mon) => ELM_STARTERS.includes(mon)) : [])
async function sendStarterEgg($) {
  const own = S.johto?.starter ?? (await $.store.get(ELM_STARTER_KEY))?.value
  if (!ELM_STARTERS.includes(own)) return
  const saved = await $.store.get(DEX_KEY)
  const dex = saved && typeof saved === 'object' ? saved : {}
  const due = starterEggsDue({ cozy: S.cozy, badges: Object.keys(S.johtoGyms).length, giftAt: dex[own]?.caught, now: S.nowMs })
  const sent = starterEggsOf(await $.store.get(ELM_EGGS_KEY))
  const mon = ELM_STARTERS.find((key) => key !== own && !sent.includes(key))
  if (!mon || sent.length >= due) return
  if (!(await restoreSettled($))) {
    checkedOn = null
    return
  }
  if (!(await claimOnce($, ELM_EGGS_KEY, (held) => starterEggsOf(held).length > sent.length, [...sent, mon]))) return
  // The next, due too, is looked at in a minute
  checkedOn = null
  const egg = giftEgg([mon], dex, Math.random)
  const undo = () => $.store.set(ELM_EGGS_KEY, { value: sent })
  if (!S.cozy) {
    const word = t('Professor Elm called to cheer your {n} Johto badges, and sent you an Egg from his lab.', { n: ELM_EGG_BADGES[sent.length] })
    try {
      await givenEgg($, egg, word)
    } finally {
      // An Egg that didn't reach the save goes again
      if (!(await eggKept($, mon))) await undo()
    }
    return
  }
  let kept
  try {
    kept = await keepCaught($, egg)
  } catch (err) {
    await undo()
    throw err
  }
  const word = t('Professor Elm called, glad to hear how well your {mon} is doing, and sent you an Egg from his lab.', { mon: displayName(own) })
  await hatchTold($, egg, kept, (name) => word + ' ' + t('It hatched as it came: a {name}!', { name }))
  $.ui.invalidate('ui.render')
}
