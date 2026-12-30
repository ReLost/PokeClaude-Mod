// What the Orange Islands have besides their trials in play, from 1.6.3 (islandlife.js tells it),
// moved on at each answered turn there: the grove's Snorlax eats its fruit and gets up to battle,
// ending caught or with the islanders' basket; the festival's spheres are found one by one and its
// song heard; and your mon finds the shell of each island reached.

import { someoneAt } from '../ahead.js'
import { shellsDue, festivalOn, groveOn, grovePick, songDue, spheresFound, snorlaxUp, waitsAt } from '../islandlife.js'
import { FRUITS, onLapras, SPHERES } from '../orange.js'
import { inPast } from '../past-art.js'
import { nameOf } from '../records.js'
import { ORANGE_ISLANDS } from '../routes-orange.js'
import { visitNow } from '../routes.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { isOpen } from '../trainerlevel.js'
import { putBack } from './bag.js'
import { oakTells, oakTellsNow } from './guide.js'
import { changeOrange } from './islands.js'
import { note } from './journaling.js'
import { islandNews, isIslandNews, SHELL_NEWS } from './orangenews.js'
import { panesChanged } from './panes.js'
import { visitOf } from './spawning.js'
import { smallToast, toast } from './toasts.js'

// Oak's word of what is particular to an island, once a save, ahead of the rest that waits as it's of
// today's place, one of an island left behind dropped
export async function tellIsland($, name) {
  const news = islandNews(name)
  if (news === null || S.orange.told.includes(name)) return
  let first = false
  await changeOrange($, (orange) => {
    first = !orange.told.includes(name)
    return first ? { ...orange, told: [...orange.told, name] } : orange
  })
  if (first) await oakTellsNow($, news, isIslandNews)
}

export async function islandTurn($) {
  // A place debug only shows saves nothing
  const place = S.placeTried === null ? visitNow() : null
  // An island reached before 1.6.3 has Oak's word of it now, on a trip back too
  if (waitsAt(place) || someoneAt(place?.name)) await tellIsland($, place.name)
  if (groveOn(place)) await groveTurn($)
  if (songDue(place)) await hearSong($)
  else if (festivalOn(place) && !spheresFound()) await findSphere($)
  if (shellsDue().length > 0) await findShells($)
}

// The chapter changed by change, which gives null for nothing left to change, as another session
// did it first; answers whether it changed
async function changed($, change) {
  let did = false
  await changeOrange($, (orange) => {
    const next = change(orange)
    did = next !== null
    return next ?? orange
  })
  if (did) {
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  return did
}

// A turn in the grove: a fruit eaten in its sleep, then up, spawning.js bringing it to battle. A
// battle its session closed on, or a strip with no room for one, ends with the basket; a session
// drawing no strip leaves it to one that does
const BATTLE_LOST_MS = 60 * 60 * 1000
async function groveTurn($) {
  const { met } = S.orange.snorlax
  if (met !== null) return S.wild?.grove || Math.abs(S.nowMs - met) < BATTLE_LOST_MS ? undefined : groveEnds($, 'basket')
  if (!snorlaxUp()) return eatFruit($)
  if (S.bandId !== null && !visitOf(grovePick())) await groveEnds($, 'basket')
}
async function eatFruit($) {
  // Counted as this turn ate, as a sync may put an older chapter back in between
  let eaten = 0
  const ate = await changed($, (orange) => {
    eaten = orange.snorlax.eaten + 1
    return eaten > FRUITS ? null : { ...orange, snorlax: { ...orange.snorlax, eaten } }
  })
  if (!ate) return
  const left = FRUITS - eaten
  if (left > 0) return smallToast($, '🍊 ' + t(left === 1 ? 'Snorlax eats a grapefruit in its sleep: 1 left.' : 'Snorlax eats a grapefruit in its sleep: {n} left.', { n: left }))
  toast($, '🍊 ' + t('The last grapefruit is gone, and the Snorlax gets up! It looks around for more: get ready for a battle.'))
}

// The battle over: caught, or gone, the islanders then giving a basket of fruit for your mons
const BASKET = ['Sitrus Berry', 'Sitrus Berry', 'Oran Berry', 'Oran Berry']
async function groveEnds($, end) {
  if (!(await changed($, (orange) => (orange.snorlax.end === null ? { ...orange, snorlax: { ...orange.snorlax, end } } : null))) || end === 'caught') return
  if (isOpen('bag')) await putBack($, BASKET)
  toast($, '🧺 ' + t('The Snorlax trots off to sleep it all off. The grove is safe, and the islanders thank you with a basket of fruit: 2 Sitrus Berries and 2 Oran Berries.'))
  note($, 'item', t("The Grapefruit Islands' thanks: a basket of fruit"))
}
// The battle's end as battling.js left it, kept; gone before it reached your mon, it comes again
export async function stepGrove($) {
  const over = S.groveOver
  S.groveOver = null
  if (over !== 'again') return groveEnds($, over)
  await changed($, (orange) => (orange.snorlax.end === null ? { ...orange, snorlax: { ...orange.snorlax, met: null } } : null))
}

// A sphere of the festival found, fire, then ice, then lightning, the last telling of the song
const SPHERE_WORDS = ['{name} finds the sphere of fire!', '{name} finds the sphere of ice!', '{name} finds the sphere of lightning!']
async function findSphere($) {
  let spheres = 0
  const found = await changed($, (orange) => {
    spheres = orange.festival.spheres + 1
    return spheres > SPHERES ? null : { ...orange, festival: { ...orange.festival, spheres, day: dayKey(S.nowMs) } }
  })
  if (!found) return
  const words = '🎐 ' + t(SPHERE_WORDS[spheres - 1], { name: nameOf(S.mon) })
  if (spheres < SPHERES) return smallToast($, words)
  toast($, words + ' ' + t('All three are back in their shrine. From 18:00 the islanders play their old song by the sea.'))
}
// The song heard, a shadow passing out at sea, once the strip shows its beach: drawn here, with no
// foe on it, your mon off Lapras, and no day of the past shown
async function hearSong($) {
  if (S.bandId === null || S.wild || onLapras(visitNow()) || inPast()) return
  if (!(await changed($, (orange) => (orange.festival.seen ? null : { ...orange, festival: { ...orange.festival, seen: true } })))) return
  S.songAt = S.tick
  toast($, '🎐 ' + t("The islanders' old song drifts over the water, and far out something huge rises from the sea, listens, and is gone."))
  note($, 'event', t('Heard the song of Shamouti Island, and saw a great shadow out at sea'))
}

// The shells of the islands reached, one as you reach it, those of islands sailed before 1.6.3 at once
async function findShells($) {
  let found = []
  let had = 0
  await changed($, (orange) => {
    found = shellsDue()
    had = orange.shells
    return found.length > 0 ? { ...orange, shells: orange.shells + found.length } : null
  })
  if (found.length === 0) return
  const words = found.length === 1 ? t('{name} found a shell on {place}!', { name: nameOf(S.mon), place: found[0] }) : t("{name} kept {n} shells from the islands you've reached!", { name: nameOf(S.mon), n: found.length })
  const first = had === 0
  const whole = had + found.length >= ORANGE_ISLANDS.length
  if (whole) toast($, '🐚 ' + words + ' ' + t('The necklace on the door in your room is whole: twelve islands, twelve shells.'))
  else smallToast($, '🐚 ' + words)
  if (whole || found.length > 1 || first) note($, 'item', '🐚 ' + (whole ? t('The shell necklace is whole: twelve islands, twelve shells') : words))
  if (first) await oakTells($, SHELL_NEWS)
}
