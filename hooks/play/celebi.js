// Celebi's story as it plays (celebi.js tells it): Kurt's calls about the GS Ball, Celebi coming
// out of it at the shrine in Ilex Forest, or on its own in Cozy mode, and the days in the past it
// takes you back to: your first week the day after, and the day the time capsule kept a month
// before, once a month after it joined you. A day in the past opens at a turn's end, by one
// session, never on a day its wild mons matter, and lasts till you take Celebi's offer back.

import { capsuleOf, dateOf, memoryDue } from '../capsule.js'
import { backAfter, backOffered, celebiOf, CELEBI, CELEBI_LEVEL, COZY_BALL_DAYS, firstPartner, firstWeekCaught, firstWeekEchoes, holdsGsBall, kurtCallDue, SHRINE, withKurtCall } from '../celebi.js'
import { isCaught } from '../dex.js'
import { baseOf } from '../egg.js'
import { isLaprasDay } from '../events.js'
import { focusOn } from '../focus.js'
import { daysIntoJourney } from '../johto.js'
import { questsOf, waitsOnWild } from '../quests.js'
import { roamersAt } from '../roaming.js'
import { legendOpen, placeByName, placesToday, ROUTES } from '../routes.js'
import { S } from '../state.js'
import { t } from '../i18n.js'
import { giveMon } from './errands.js'
import { visitBusy, visitScene } from './gyms.js'
import { logOnce } from './errors.js'
import { isChampion } from './league.js'
import { legendPlace } from './legends.js'
import { panesChanged } from './panes.js'
import { claimed, claimOnce } from './saving.js'
import { toast } from './toasts.js'
import { dayKey, fullDate } from '../dates.js'
import { CAPSULE_KEY, CELEBI_BACK_TOLD_KEY, CELEBI_CLAIM_KEY, CELEBI_GIVEN_KEY, CELEBI_KEY, DEBUG_KEY, DEX_KEY, QUESTS_KEY, STATS_KEY } from '../storekeys.js'

const BEAT_MS = 6000
const OAK = { title: 'Professor Oak', leader: 'Professor Oak', portraits: ['oak'], type: null, key: 'celebi', team: [] }
// Celebi coming out of the GS Ball, a line at a time: at the shrine, or in Cozy mode at home
const shrineBeats = (cozy) =>
  [
    { says: cozy ? 'A parcel from Kurt of Azalea Town: a ball of gold and silver, the GS Ball. It is trembling! Something inside wants out!' : 'The GS Ball is trembling at the shrine! Something inside wants out!' },
    { mon: CELEBI, says: 'Celebi! The guardian of the forest, who travels through time!' },
    { mon: CELEBI, says: 'It wants to show you something. Soon it takes you back to the day it all began.' },
  ].map((beat) => ({ ...beat, portraits: ['oak'], npc: true, ms: BEAT_MS }))

// Celebi's story as saved, read again, as another session may have moved it on, the day in the
// past it shows worked out again only as it changed; whether it changed
export async function loadCelebi($) {
  const celebi = celebiOf(await $.store.get(CELEBI_KEY))
  if (JSON.stringify(celebi) === JSON.stringify(S.celebi)) return false
  const memoryWas = S.celebi.memory
  S.celebi = celebi
  if (JSON.stringify(celebi.memory) !== JSON.stringify(memoryWas)) S.memoryView = celebi.memory ? await memoryView($, celebi.memory) : null
  return true
}
// The day in the past shown worked out anew, as a session starts: the first week's needs the day
// the journey began, known only once the save has loaded
export async function viewMemoryAnew($) {
  if (S.celebi.memory) S.memoryView = await memoryView($, S.celebi.memory)
}
// The same as sessions sync, every pane drawn again for a change another session made
export async function syncCelebi($) {
  if (!(await loadCelebi($))) return
  panesChanged()
  $.ui.invalidate('ui.render')
}
async function saveCelebi($, change) {
  const next = change(celebiOf(await $.store.get(CELEBI_KEY)))
  await $.store.set(CELEBI_KEY, next)
  S.celebi = next
  return next
}

// Kurt's call heard, the GS Ball taken for his study or given back, as the store has it due still,
// whether it was; and what he says
export async function kurtRang($, now) {
  let rang = false
  await saveCelebi($, (celebi) => {
    rang = kurtCallDue(celebi, true, now)
    return rang ? withKurtCall(celebi, now) : celebi
  })
  return rang
}
// Kurt's words, his first call's for the GS Ball Professor Ivy gave you, from 1.5.0, his own
export const kurtWords = (celebi) =>
  t(
    celebi.ballAt === null && S.orange.ivy !== null
      ? "Kurt here, of Azalea Town. The GS Ball you brought me from Professor Ivy: I've studied it all through your journey, and I'm nearly there. Give me a few more days!"
      : celebi.ballAt === null
        ? "Kurt here, of Azalea Town. Someone brought a strange Poké Ball to Goldenrod's Pokémon Center, gold and silver, and no one can open it. The GS Ball, they call it. Let me study it for a few days!"
        : "Kurt again. I couldn't open the GS Ball, but it hums near the trees. Take it to the shrine in Ilex Forest. I have a feeling something waits for it there.",
  )

// What a day in the past shows: its date, place, the mon you had out, your trainer's look, the
// mons echoing by, and your thought of it; your first week from the Pokédex and the box, a day
// kept from the time capsule
// kept from the time capsule; and the place whose scenery the scene shows
async function memoryView($, memory) {
  if (memory.day === 'first') {
    const start = S.journeyStart
    const partner = firstPartner(await $.store.get(STATS_KEY))
    const dex = await $.store.get(DEX_KEY)
    return { first: true, date: start, place: ROUTES[0], scenery: ROUTES[0], mon: partner ? baseOf(partner) : null, level: 5, look: S.look, echoes: firstWeekEchoes(dex, start), sentence: null, dexThen: firstWeekCaught(dex, start) }
  }
  const record = capsuleOf(await $.store.get(CAPSULE_KEY)).days[memory.day] ?? {}
  const place = record.place ?? null
  return { first: false, date: dateOf(memory.day).getTime(), place, scenery: placeByName(place?.name), mon: record.mon ?? null, level: record.level ?? null, look: record.look ?? S.look, echoes: record.catches ?? [], sentence: record.sentence ?? null, dexThen: record.dexCaught ?? null }
}

// Each answered turn's end: the GS Ball opening, a day in the past begun or ended, and Celebi's
// offer to take you back told once it stands
export async function celebiTurn($) {
  if (S.choosing) return
  await syncCelebi($)
  await openGsBall($)
  await stepMemory($)
}

// Celebi out of the GS Ball: at the shrine once the journey or a trip comes by, or in Cozy mode
// COZY_BALL_DAYS into your journey; by one session
async function openGsBall($) {
  const celebi = S.celebi
  if (celebi.metAt !== null || focusOn() || S.wild || visitBusy()) return
  const due = S.cozy ? daysIntoJourney(S.nowMs, S.journeyStart) >= COZY_BALL_DAYS : holdsGsBall(celebi) && placesToday().some((place) => place.name === SHRINE)
  if (!due || !(await claimed($, CELEBI_CLAIM_KEY))) return
  const fresh = await saveCelebi($, (saved) => (saved.metAt === null ? { ...saved, ballAt: saved.ballAt ?? S.nowMs, metAt: S.nowMs } : saved))
  if (fresh.metAt !== S.nowMs) return
  visitScene(OAK, shrineBeats(S.cozy))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A day in the past: Celebi's offer to go back told once, or today's begun once due
async function stepMemory($) {
  const today = dayKey(S.nowMs)
  const { memory } = S.celebi
  if (memory) return tellOffer($, memory)
  const day = memoryDay(today, capsuleOf(await $.store.get(CAPSULE_KEY)))
  if (!day || S.wild || visitBusy() || (await wildDay($)) || !(await claimed($, CELEBI_CLAIM_KEY))) return
  const fresh = await saveCelebi($, (saved) => (saved.memory || saved.visits.some((v) => v.on === today) ? saved : { ...saved, memory: { on: today, day, at: S.nowMs }, visits: [...saved.visits, { on: today, day }] }))
  if (fresh.memory?.at !== S.nowMs) return
  S.memoryView = await memoryView($, fresh.memory)
  toast($, '🍃 ' + t('A green light, leaves swirling... Celebi takes you back to {date}!', { date: fullDate(new Date(S.memoryView.date)) }))
  panesChanged()
}
// Whether today's wild mons matter more than a day in the past, which holds them back: Lapras's
// Friday, a legend or a roaming beast that may come at the place, as legendHere has them, or one
// of today's quests waiting on a wild mon, or on the day's quests yet to be rolled
async function wildDay($) {
  if (isLaprasDay(S.nowMs)) return true
  const dex = await $.store.get(DEX_KEY)
  const place = legendPlace()
  if (!(S.legendRest > 0) && (legendOpen(dex, isChampion(), place) || roamersAt(place?.name).some((mon) => !isCaught(dex?.[mon])))) return true
  if (!S.questsOn) return false
  const quests = questsOf(await $.store.get(QUESTS_KEY), dayKey(S.nowMs))
  return quests === null || waitsOnWild(quests)
}
// The day Celebi takes you back to today, or null: your first week the day after you met it,
// and once it joined you, the day the capsule kept a month before
function memoryDay(today, capsule) {
  const { metAt, joinedAt, visits } = S.celebi
  if (metAt === null) return null
  if (joinedAt === null) return today > dayKey(metAt) ? 'first' : null
  return memoryDue(capsule, visits, today)
}
// Told by one session alone, once for each day in the past, a reload or not; none for a debug one
let toldAt = null
async function tellOffer($, memory) {
  if (memory.debug || toldAt === memory.at || !backOffered(memory, S.nowMs)) return
  toldAt = memory.at
  panesChanged()
  if (await claimOnce($, CELEBI_BACK_TOLD_KEY, (saved) => saved?.value === memory.at, memory.at)) toast($, '🍃 ' + t('Celebi circles you, restless: it wants to take you back to today.'))
}

// /pokemon back: back to today with Celebi, once it offers
export async function backCommand($) {
  const { memory } = S.celebi
  if (!memory || !S.memoryView) return { text: t("You aren't in a day in the past.") }
  if (!backOffered(memory, S.nowMs)) return { text: t('Celebi wants to show you a little more of this day first.') }
  await goBack($)
  return { text: t('Back to today with Celebi.') }
}

// /pokemon past [day], debug: a day in the past now, your first week or a day the capsule kept,
// Celebi offering to go back at once, and no visit counted nor Celebi given
export async function pastCommand($, day) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const kept = capsuleOf(await $.store.get(CAPSULE_KEY)).days
  const memory = { on: dayKey(S.nowMs), day: kept[day] ? day : 'first', at: 0, debug: true }
  memory.at = S.nowMs - backAfter(memory)
  await saveCelebi($, (saved) => ({ ...saved, memory }))
  S.memoryView = await memoryView($, memory)
  panesChanged()
  return { text: 'Celebi takes you back to ' + (memory.day === 'first' ? 'your first week' : memory.day) + ', as a test.' }
}

// Back to today with Celebi, by its offer taken: after your first week it joins you, given by one
// session alone
let goingBack = false
export async function goBack($) {
  if (goingBack) return
  goingBack = true
  try {
    // Ended already, as by another session, the panes catch up and nothing is saved
    await syncCelebi($)
    if (!S.celebi.memory) return
    const before = S.celebi
    const view = S.memoryView
    const after = await saveCelebi($, (saved) => ({ ...saved, memory: null, ...(saved.memory?.day === 'first' && !saved.memory.debug && saved.joinedAt === null ? { joinedAt: S.nowMs } : {}) }))
    S.memoryView = null
    panesChanged()
    $.ui.invalidate('ui.render')
    if (before.joinedAt === null && after.joinedAt === S.nowMs && (await claimOnce($, CELEBI_GIVEN_KEY, Boolean, true))) {
      const giver = { who: 'Celebi', at: SHRINE, level: CELEBI_LEVEL, thanks: 'Biii!' }
      try {
        await giveMon($, giver, CELEBI, t('Came back with you from a day in the past'))
      } catch (err) {
        // Celebi that didn't reach the box, a restore under way or a write failing, waits in the
        // day in the past to be gone back with again
        if (S.stats[CELEBI]) throw err
        await $.store.delete(CELEBI_GIVEN_KEY)
        await saveCelebi($, (saved) => ({ ...saved, memory: before.memory, joinedAt: null }))
        S.memoryView = view
        panesChanged()
        throw err
      }
    } else toast($, '🍃 ' + t('A green light, leaves swirling... and you are back in today.'))
  } catch (err) {
    logOnce($, err)
  } finally {
    goingBack = false
  }
}


