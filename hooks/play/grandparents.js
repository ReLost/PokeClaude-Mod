// Grandparents' Day, Dzień Babci i Dziadka, January 21 and 22: an elderly couple drop by and ask
// you to take their Pokémon on your adventure. It travelled the world with them, but their
// knees aren't what they used to be; it's an absolute sweetheart, they say, the gentlest little
// thing, and out of the ball comes Machoke. Once a year, after an answered turn on either day,
// by one session, kept under grandparents as the year; Cozy mode sets it aside.

import { placeNow, ROUTES } from '../routes.js'
import { focusOn } from '../focus.js'
import { S } from '../state.js'
import { giveMon } from './errands.js'
import { visitBusy, visitScene } from './gyms.js'
import { logOnce } from './errors.js'
import { panesChanged } from './panes.js'
import { claimed } from './saving.js'
import { t } from '../i18n.js'
import { DEBUG_KEY, GRANDPARENTS_CLAIM_KEY, GRANDPARENTS_KEY } from '../storekeys.js'

const COUPLE = { title: 'Grandparents', leader: 'Ruth & Walter', portraits: ['grandma', 'grandpa'], type: null, key: 'grandparents', team: [] }
const GIFT = 'machoke'
const GIFT_LEVEL = 30
const BEAT_MS = 6000

// Their scene, a line at a time, Machoke coming out for the last
export const GRANDPARENTS_BEATS = [
  { portraits: ['grandma', 'grandpa'], says: "Oh, hello, dear! It's Grandparents' Day, and we have a favor to ask." },
  { portraits: ['grandpa', 'grandma'], says: 'Our Pokémon traveled the whole world with us. But our knees are not what they used to be.' },
  { portraits: ['grandma', 'grandpa'], says: "It deserves new adventures. Would you take it with you? It's an absolute sweetheart, the gentlest little thing!" },
  { portraits: ['grandpa', 'grandma'], says: 'Out you come, little one!' },
  { portraits: ['grandma', 'grandpa'], mon: GIFT, says: 'See? A sweetheart. Take good care of each other!' },
].map((beat) => ({ ...beat, npc: true, ms: BEAT_MS }))

// Whether today is the day, the 21st or the 22nd of January
export const grandparentsDay = (ms) => {
  const day = new Date(ms)
  return day.getMonth() === 0 && (day.getDate() === 21 || day.getDate() === 22)
}

// Machoke handed over, as the scene ends or as a later turn finds the gift still owed: once,
// by one session, and the day's own visit alone marks the year
let giving = false
async function giveSweetheart($, marks) {
  if (giving) return
  giving = true
  try {
    const year = new Date(S.nowMs).getFullYear()
    const visited = visitedOf(await $.store.get(GRANDPARENTS_KEY))
    if (marks && visited.year === year && visited.given) return
    if (!(await claimed($, GRANDPARENTS_CLAIM_KEY))) return
    // Another session may have handed it over meanwhile
    const since = visitedOf(await $.store.get(GRANDPARENTS_KEY))
    if (marks && since.year === year && since.given) return
    const at = placeNow()?.name ?? ROUTES[0].name
    const giver = { who: 'Ruth and Walter', at, level: GIFT_LEVEL, thanks: 'Take good care of our sweetheart!' }
    // Given, then marked, so one going wrong is given again later rather than never; given twice,
    // the second is one the box knows already
    await giveMon($, giver, GIFT, t("A gift from Ruth and Walter on Grandparents' Day"))
    if (marks) await $.store.set(GRANDPARENTS_KEY, { year, given: true })
  } finally {
    giving = false
  }
}

// Their visit, then Machoke given once the scene has played out; marks whether the year counts
// it, which the debug visit leaves alone so the day itself still comes
export function playGrandparents($, marks = true) {
  visitScene(COUPLE, GRANDPARENTS_BEATS)
  panesChanged()
  $.ui.invalidate('ui.render')
  $.clock.after(GRANDPARENTS_BEATS.length * BEAT_MS, () => {
    giveSweetheart($, marks).catch((err) => logOnce($, err))
  })
}

// The year as saved: the year their visit played, and whether Machoke was handed over
const visitedOf = (saved) => (typeof saved === 'number' ? { year: saved, given: true } : { year: saved?.year ?? null, given: saved?.given === true, until: Number.isFinite(saved?.until) ? saved.until : 0 })

export async function grandparentsVisit($) {
  if (S.cozy || S.choosing || focusOn()) return
  const year = new Date(S.nowMs).getFullYear()
  const visited = visitedOf(await $.store.get(GRANDPARENTS_KEY))
  // A session closed during the scene leaves the gift owed: it goes in at this turn, no scene,
  // once their scene is over, which hands it over itself, their day over by then or not
  if (visited.year === year) return visited.given || visitBusy() || S.nowMs < visited.until ? undefined : giveSweetheart($, true)
  if (!grandparentsDay(S.nowMs)) return
  if (S.wild || visitBusy() || !(await claimed($, GRANDPARENTS_CLAIM_KEY))) return
  // Read again under the claim, as a session that claimed a moment before may have begun it
  if (visitedOf(await $.store.get(GRANDPARENTS_KEY)).year === year) return
  // Saved with when the scene ends, so a session it isn't playing in waits for it
  await $.store.set(GRANDPARENTS_KEY, { year, given: false, until: S.nowMs + GRANDPARENTS_BEATS.length * BEAT_MS })
  playGrandparents($)
}

// /pokemon grandparents, debug: their visit now, Machoke given as on the day
export async function grandparentsCommand($) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (S.cozy) return { text: "Grandparents' Day is set aside in Cozy mode." }
  playGrandparents($, false)
  return { text: "Ruth and Walter drop by, as on Grandparents' Day." }
}
