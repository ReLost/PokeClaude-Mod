// The phone in play: the 📞 in the pane's corner opens the contacts, a call rings a moment and
// then shows in the row under the scene where Oak tells his news, and /pokemon call places one
// from the terminal. Mom rings on her own on your birthday and deep in a night of work, Oak
// calls back after a call he missed, and Professor Elm asks for your help at the Ruins of Alph;
// elsewhere than the desktop their words come as a toast.

import { berryThanks, blueFirst, blueShouts, callsOf, daisyFirst, daisySays, isLate, isWrongNumber, momBirthday, momBusy, momCall, momNight, NIGHT_HOURS, NIGHT_TURNS, wasLate, oakAfterBlue, oakAsleep, oakAway, oakAwayUntil, oakCall, oakCallingBack, oakTooSoon, oakTopics, parcelItem, waitOf, wrongNumber } from '../calls.js'
import { CONTACTS, contactName, contactWords, dayPool, isContact, JOY_PORYGON, metContacts, POOL_SIZE } from '../contacts.js'
import { dexKey, isCaught } from '../dex.js'
import { binderOf, cardNews } from '../binder.js'
import { askedAbout, sandwichOf, withAsked } from '../sandwich.js'
import { partyList } from '../team.js'
import { activeCalendarEvent, activeEvent, isBirthdayOn } from '../events.js'
import { BERRY_ITEMS } from '../garden.js'
import { gardenWorkOf } from '../gardenwork.js'
import { changeGardenWork } from './gardenwork.js'
import { displayName } from '../names.js'
import { ranchOpen } from '../ranch.js'
import { inBox, isFainted, isGone, isHealing } from '../status.js'
import { MON_TYPES } from '../types.js'
import { isRaining } from '../weather.js'
import { titled, typeAdvice, typeWords } from '../gyms.js'
import { clockTime, journalOf, tallyFor } from '../journal.js'
import { levelOf, nameOf } from '../records.js'
import { nearestTask, nearestToStar, RESEARCHED_AT, researchFacts, researchFrom, researchOn, taskParts } from '../research.js'
import { placeWild, visitNow } from '../routes.js'
import { pinkAt } from '../orange.js'
import { S } from '../state.js'
import { onDesktop } from '../surface.js'
import { isOpen, levelWords, TRAINER_LEVELS } from '../trainerlevel.js'
import { dayStill, runOn } from '../workdays.js'
import { bagNow, giveOrOwe, takeItem, withArticle } from './bag.js'
import { seeOptions } from './newoptions.js'
import { challengeRegion, nextFoe, visitBusy } from './gyms.js'
import { hintWords, missingHint } from './oakreports.js'
import { claimed, claimedAsRead } from './saving.js'
import { toast } from './toasts.js'
import { focusOn } from '../focus.js'
import { celebiOf, kurtCallDue } from '../celebi.js'
import { kurtRang, kurtWords } from './celebi.js'
import { isJohtoChampion } from './league.js'
import { elmCallButtons, elmCallWords, elmKindOf, elmRang, elmRingDue, readAlph } from './alph.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { CALLS_KEY, CELEBI_KEY, DAY_KEY, DEX_KEY, GARDEN_WORK_KEY, JOURNAL_KEY, KADABRA_BINDER_CLAIM_KEY, KADABRA_BINDER_KEY, MOM_PARCEL_CLAIM_KEY, MOM_SANDWICH_CLAIM_KEY, MOM_SANDWICH_KEY, RESEARCH_KEY } from '../storekeys.js'

// A call rings this long before it's picked up, and a call coming in rings this long unanswered
const DIAL_TICKS = 30
const RING_MS = 3 * 60 * 1000
// A call on the line left untouched this long is let go, so a forgotten one covers nothing for long
const TALK_MS = 10 * 60 * 1000
const CALLERS = { oak: 'Professor Oak', mom: 'Mom', kurt: 'Kurt', elm: 'Professor Elm', mimey: 'Mr. Mime', daisy: 'Daisy', jessie: 'Jessie', james: 'James', meowth: 'Meowth' }
export const callerName = (caller) => (isContact(caller) ? contactName(caller) : t(CALLERS[caller]))

// The phone opens with a Trainer level, framed in gold as new till first pressed
export const PHONE_OPTION = 'corner:phone'
export const phoneOpen = () => isOpen('phone')

// Whether the phone has the row under the scene: a call, or the contacts open
export const callShown = () => S.call !== null || S.phoneOpen

// The calls as saved, and a change to them saved over what the store holds now
async function savedCalls($) {
  S.calls = callsOf(await $.store.get(CALLS_KEY))
  return S.calls
}
// A change as a function is made of the calls as the store holds them now
// A call talked, counted toward the Trainer Card's ribbons
const talked = (fresh) => ({ count: fresh.count + 1 })
async function saveCalls($, change) {
  const fresh = callsOf(await $.store.get(CALLS_KEY))
  S.calls = { ...fresh, ...(typeof change === 'function' ? change(fresh) : change) }
  await $.store.set(CALLS_KEY, S.calls)
}

// Mom's parcel of the day taken to send, calls as read, while it is due: out of Cozy mode, claimed,
// and still not sent as the store holds it now, so of two sessions sending it at once one does, one
// sent for a later day, as a clock set back has it, counting as sent; marked sent at once, one taker of this session at a time, so her call and a courier never both
// send it. Whether this one took it.
let parcelTakers = Promise.resolve()
function takeParcel($, calls, today) {
  const run = parcelTakers.then(() => parcelTaken($, calls, today))
  parcelTakers = run.catch(() => false)
  return run
}
async function parcelTaken($, calls, today) {
  if (S.cozy || dayStill(calls.parcel, today) || !(await claimed($, MOM_PARCEL_CLAIM_KEY)) || dayStill((await savedCalls($)).parcel, today)) return false
  await saveCalls($, { parcel: today })
  return true
}
// Mom's parcel of the day flown in by a courier, as her first call sends it, only while she sent
// none on the day it flew, today unless given; pick picks it. What she sent, or null.
export async function parcelFlown($, pick, today = dayKey(S.nowMs)) {
  if (!(await takeParcel($, await savedCalls($), today))) return null
  const item = pick()
  await giveOrOwe($, item, t('from Mom'))
  return item
}

// A call on the line: who, what they say, the topics left, the moment it's picked up, and who
// picks up first a while, { who, says }, as Blue at Oak's, or null
const RELAY_TICKS = 60
function onLine(who, says, { topics = [], mimey = false, relay = null } = {}) {
  S.call = { who, mimey, says, topics, dialUntil: S.tick + DIAL_TICKS, ring: null, until: S.nowMs + TALK_MS, relay, relayUntil: S.tick + DIAL_TICKS + (relay ? RELAY_TICKS : 0), berry: null }
  S.phoneOpen = false
  S.tabsDirty.add('main')
  return true
}

// Call who, Oak, Mom, or one of the day's others, as its button or /pokemon call does: one call
// at a time, so a double click places one; answers whether a call went on the line
let placing = false
async function placeCall($, who, random = Math.random) {
  if (placing || !(who === 'oak' || who === 'mom' || isContact(who))) return false
  placing = true
  try {
    const placed = await dial($, who, random)
    // Who you dialed, shown while it rings, whoever then picks up
    if (placed && S.call) S.call = { ...S.call, dialed: who }
    return placed
  } finally {
    placing = false
  }
}
async function dial($, who, random) {
  const now = await $.clock.now()
  if (isContact(who)) return callContact($, who, now, random)
  await saveCalls($, (fresh) => ({ dialed: fresh.dialed + 1 }))
  const calls = S.calls
  // A wrong number, saving nothing more
  if (isWrongNumber(calls.dialed)) {
    const wrong = wrongNumber(calls.dialed)
    return onLine(wrong.who, wrong.says)
  }
  const wait = waitOf(calls, who, now)
  if (who === 'oak') return callOak($, { now, calls, wait }, random)
  if (wait > 0) {
    const busy = momBusy(random)
    return onLine('mom', busy.says, { mimey: busy.mimey })
  }
  const parcel = (await takeParcel($, calls, dayKey(now))) ? parcelItem(random) : null
  const facts = await momFacts($, now, parcel, calls)
  // Up late now kept for her next call; your berry thanked once
  await saveCalls($, (fresh) => ({ mom: now, ...(parcel ? { parcel: dayKey(now) } : {}), momLate: isLate(facts.hour) ? dayKey(now) : null, ...(facts.thanks ? { sent: { ...fresh.sent, thanked: true } } : {}), ...talked(fresh) }))
  // The berry to send picked from your Bag before her parcel goes in, so hers isn't offered back
  const berry = await berryToSend($, calls, now)
  if (parcel) await giveOrOwe($, parcel, t('from Mom'))
  onLine('mom', momCall(facts, random))
  if (facts.cardNews) await cardAsked($)
  if (facts.sandwich) await sandwichAskedOf($, facts.sandwich)
  if (facts.scarecrow) await changeGardenWork($, (work) => (work.scarecrow === 'sent' ? { ...work, scarecrow: 'told' } : null))
  S.call = { ...S.call, berry }
  return true
}
async function callOak($, { now, calls, wait }, random) {
  if (isNight(now)) return onLine('oak', oakAsleep())
  if (wait > 0) return onLine('oak', oakTooSoon(wait, now))
  const back = oakAwayUntil(calls, now, random)
  if (back !== null) {
    await saveCalls($, { back })
    return onLine('oak', oakAway())
  }
  // Picked up, the call back owed for an earlier one is let go
  await saveCalls($, (fresh) => ({ oak: now, back: null, ...talked(fresh) }))
  const call = oakCall(await oakFacts($), random, { ...dayFacts(now), blue: blueFirst(calls.dialed) })
  // Now and then Blue picks up first and shouts for him, or, but in Cozy mode, Daisy fetches him
  if (blueFirst(calls.dialed)) return onLine('oak', oakAfterBlue() + ' ' + call.says, { topics: call.topics, relay: { who: 'blue', says: blueShouts(random) } })
  const relay = !S.cozy && daisyFirst(calls.dialed) ? { who: 'daisy', says: daisySays(monAbout(), random) } : null
  return onLine('oak', call.says, { topics: call.topics, relay })
}
// Deep in the night, as NIGHT_HOURS has it, when Oak sleeps and Mom may ring on her own
const isNight = (now) => new Date(now).getHours() >= NIGHT_HOURS[0] && new Date(now).getHours() < NIGHT_HOURS[1]
// Your mon's name as callers say it, or null with none out
const buddyName = () => (S.mon && S.stats[S.mon] ? nameOf(S.mon) : null)
// Its name while it's about, not fainted nor at the Pokémon Center, for a call to hear it, or null
const monAbout = () => (buddyName() && !isFainted(S.mon) && !isHealing(S.mon) ? buddyName() : null)
// The calendar's day for a call: the event on it, your birthday aside, and whether it's your birthday
// The calendar's event beneath a birthday has its words, the birthday its own
const dayFacts = (now) => ({ event: (activeCalendarEvent(now) ?? activeEvent(now))?.name ?? null, birthday: isBirthday(now) })

// A berry to send Mom, the one you have most of, once a day, while the Bag is open; none in Cozy
// mode, which sets items aside
async function berryToSend($, calls, now) {
  if (S.cozy || !isOpen('bag') || calls.sent?.day === dayKey(now)) return null
  const bag = await bagNow($)
  const [most] = BERRY_ITEMS.filter((item) => bag[item] > 0).toSorted((a, b) => bag[b] - bag[a])
  return most ?? null
}
async function sendBerry($) {
  const item = S.call?.berry
  if (!item) return
  S.call = { ...S.call, berry: null }
  const call = S.call
  if (!(await takeItem($, item))) return
  await saveCalls($, { sent: { day: dayKey(await $.clock.now()), item, thanked: false } })
  if (S.call === call) S.call = { ...call, says: call.says + ' ' + berryThanks(item, withArticle(item)) }
  S.tabsDirty.add('main')
}

// The day's other contacts: drawn as the day's first look at them, and topped up to POOL_SIZE
// with those met since, or null when nothing changes
function freshToday(calls, now) {
  const day = dayKey(now)
  const today = calls.today?.day === day ? calls.today : { day, pool: [], called: [] }
  const met = metContacts({ errands: S.errands, gyms: S.gyms, beats: S.story?.beats, joy: calls.joy })
  const added = dayPool(met.filter((key) => !today.pool.includes(key)), day).slice(0, Math.max(0, POOL_SIZE - today.pool.length))
  return added.length > 0 || calls.today?.day !== day ? { ...today, pool: [...today.pool, ...added] } : null
}
async function drawToday($, now) {
  if (freshToday(await savedCalls($), now)) await saveCalls($, (fresh) => ({ today: freshToday(fresh, now) ?? fresh.today }))
}
// The day's others not called yet, none in Cozy mode
const availableOf = (calls, now) => (S.cozy || calls.today?.day !== dayKey(now) ? [] : calls.today.pool.filter((key) => !calls.today.called.includes(key)))
// One of them called: their words, and gone till tomorrow
async function callContact($, who, now, random) {
  await drawToday($, now)
  const calls = await savedCalls($)
  if (!availableOf(calls, now).includes(who)) return false
  const porygon = who === 'joy' && !calls.joyPorygon && isCaught((await $.store.get(DEX_KEY))?.porygon)
  await saveCalls($, (fresh) => ({ today: { ...fresh.today, called: [...new Set([...(fresh.today?.called ?? []), who])] }, ...talked(fresh), ...(porygon ? { joyPorygon: true } : {}) }))
  return onLine(who, porygon ? t(JOY_PORYGON) : contactWords(who, random, isOpen('rematch'), { birthday: isBirthday(now), team: strongestMon() }))
}
// Your strongest mon in the box, by level, its name and types, or null
function strongestMon() {
  const [top] = Object.keys(S.stats).filter((name) => inBox(name) && !isGone(name)).toSorted((a, b) => levelOf(b) - levelOf(a))
  return top ? { name: nameOf(top), types: MON_TYPES[dexKey(top)] ?? ['Normal'] } : null
}

// A mon of yours at a Pokémon Center: Nurse Joy met, a contact from then on
export async function meetJoy($) {
  if (!callsOf(await $.store.get(CALLS_KEY)).joy) await saveCalls($, { joy: true })
}

// The next of Oak's topics
function nextTopic() {
  if (!S.call || S.call.topics.length === 0) return
  S.call = { ...S.call, says: S.call.topics[0], topics: S.call.topics.slice(1), until: S.nowMs + TALK_MS }
  S.tabsDirty.add('main')
}
function hangUp() {
  S.call = null
  S.phoneOpen = false
  S.tabsDirty.add('main')
}

// Oak's topics as the save stands, most useful first
async function oakFacts($) {
  const stored = await $.store.get(DEX_KEY)
  const dex = stored && typeof stored === 'object' ? stored : {}
  const place = visitNow()
  const mons = place && !pinkAt(place) ? placeWild(place, dex).filter((key) => !isCaught(dex[key])) : []
  const [type, at] = missingHint(dex)
  return oakTopics({
    here: mons.length > 0 ? { place: place.icon + ' ' + place.name, mons } : null,
    nearest: researchOn() ? await nearestFact($) : null,
    trainer: trainerFact(),
    gym: gymFact(),
    missing: type ? hintWords(type, at).trim() : null,
  })
}
async function nearestFact($) {
  const [research] = nearestToStar(researchFrom(await $.store.get(RESEARCH_KEY)), await researchFacts($), 1)
  const next = research ? nearestTask(research) : null
  return next ? { key: research.key, level: research.level, total: RESEARCHED_AT, task: taskParts(next.task, research.key).label, left: next.left } : null
}
function trainerFact() {
  if (S.trainerLevel === null) return null
  if (S.trainerLevel === 1) return { first: true }
  const next = TRAINER_LEVELS.find((l) => l.level === S.trainerLevel + 1)
  return next ? { level: next.level, left: Math.max(0, next.xp - S.trainerXp), opens: levelWords(next) } : null
}
function gymFact() {
  const gym = !S.cozy && isOpen('gyms') ? nextFoe(challengeRegion()) : null
  if (!gym) return null
  const [strong] = typeAdvice(gym).strong
  return { who: titled(gym), kind: typeWords(gym), strong: strong ?? null }
}

// Your day as Mom hears of it: and her first call, the time she found you up late before, the
// mon you caught last today, the rain, the calendar's day and the month, the mons on your Ranch,
// the berry you sent, still to thank you for, whether you have beaten your rival since her last
// call, and your mon while it's about to be heard
// Her word on the sandwich marked as said, for the one she asked of alone, as read again now, by
// one session, so a night's turn written meanwhile isn't written over
async function sandwichAskedOf($, left) {
  const saved = await $.store.get(MOM_SANDWICH_KEY)
  const marked = withAsked(sandwichOf(saved), left)
  if (marked && (await claimedAsRead($, MOM_SANDWICH_CLAIM_KEY, MOM_SANDWICH_KEY, saved))) await $.store.set(MOM_SANDWICH_KEY, marked)
}
// Her word on Kadabra's card marked as said, the same way
async function cardAsked($) {
  const saved = await $.store.get(KADABRA_BINDER_KEY)
  if (await claimedAsRead($, KADABRA_BINDER_CLAIM_KEY, KADABRA_BINDER_KEY, saved)) await $.store.set(KADABRA_BINDER_KEY, { ...binderOf(saved), told: true })
}
// The sandwich Mom asks of, by when she left it, or null with none to ask of
const sandwichAsked = (saved) => (S.cozy ? null : askedAbout(sandwichOf(saved)))
async function momFacts($, now, parcel, calls) {
  const tally = tallyFor(await $.store.get(DAY_KEY), now)
  const date = new Date(now)
  const count = (field) => Number(tally[field]) || 0
  const caught = journalOf(await $.store.get(JOURNAL_KEY)).findLast((e) => (e.kind === 'catch' || e.kind === 'shiny') && typeof e.mon === 'string' && dayKey(e.at) === dayKey(now))
  return {
    ...dayFacts(now),
    first: calls.mom === null,
    lastLate: wasLate(calls.momLate, now),
    caughtName: caught ? displayName(caught.mon) : null,
    raining: isRaining(),
    ranch: ranchOpen() ? (S.ranch?.residents?.length ?? 0) : 0,
    thanks: calls.sent && !calls.sent.thanked ? calls.sent.item : null,
    rivalBeaten: Object.entries(S.story?.beats ?? {}).some(([key, beat]) => key.startsWith('rival') && Number.isFinite(beat?.won) && beat.won > (calls.mom ?? -Infinity)),
    hour: date.getHours(),
    month: date.getMonth(),
    weekday: date.getDay(),
    workMs: count('workMs'),
    streak: runOn(S.streak, dayKey(now)),
    mon: buddyName(),
    monAbout: monAbout(),
    cardNews: !S.cozy && cardNews(binderOf(await $.store.get(KADABRA_BINDER_KEY))),
    sandwich: sandwichAsked(await $.store.get(MOM_SANDWICH_KEY)),
    scarecrow: !S.cozy && gardenWorkOf(await $.store.get(GARDEN_WORK_KEY)).scarecrow === 'sent',
    kadabra: !S.cozy && [S.mon, ...partyList()].some((name) => dexKey(name) === 'kadabra'),
    wins: { badges: count('badges'), shiny: count('shiny'), evolved: count('evolved'), caught: count('caught') },
    parcel,
  }
}

// What keeps a call from ringing now, or null: a call on the line or being placed, which would take
// the row from it, a choice open, a wild mon or a visit having the row, the phone not open yet,
// Focus keeping it quiet, or no surface drawing this session, so no one to hear it
export function ringHeld() {
  if (placing || S.call !== null) return 'call'
  if (S.choosing) return 'choosing'
  if (S.wild) return 'wild'
  if (visitBusy()) return 'visit'
  if (!phoneOpen()) return 'phone'
  if (focusOn()) return 'focus'
  return S.desktopOn || S.terminalOn ? null : 'unseen'
}
// A turn's end: Oak calling back once due, but not deep in the night, while he sleeps, Mom on your
// birthday, once a year, Professor Elm with his riddle or puzzle by day, and Mom deep in a night
// of work, NIGHT_TURNS since midnight, once a night; rung by the session whose turn it was, one of
// two at once
export async function ringIn($) {
  if (ringHeld()) return
  const now = await $.clock.now()
  const ring = await ringDue($, await savedCalls($), now)
  if (!ring) return
  // Elm's call waits for the pane in sight on the desktop, to ring where his help is asked
  const elm = elmKindOf(ring)
  if (elm && onDesktop() && !S.paneShown) return
  // Claimed, then due still as the store holds it now, so a session that rang it meanwhile is heard
  if (!(await claimed($, 'callRingClaim:' + ring))) return
  if (elm) await readAlph($)
  if ((await ringDue($, await savedCalls($), now)) !== ring) return
  const year = new Date(now).getFullYear()
  // Kurt's call rung already by a session it stood due in too, the story moving on once
  if (ring === 'kurt') {
    if (!(await kurtRang($, now))) return
  } else if (elm) await elmRang($, elm, !onDesktop())
  else await saveCalls($, ring === 'back' ? { back: null } : ring === 'birthday' ? { birthday: year } : { night: dayKey(now) })
  const who = ring === 'back' ? 'oak' : ring === 'kurt' ? 'kurt' : elm ? 'elm' : 'mom'
  // With no row to ring in, off the desktop, the pane out of sight, or a call placed or being placed
  // meanwhile, the words come as a toast, one that quiet toasts and Cozy mode let through
  if (!onDesktop() || !S.paneShown || S.call !== null || placing) {
    if (ring === 'back') await saveCalls($, { oak: now })
    toast($, '📞 ' + callerName(who) + ': ' + (elm ? elmCallWords(elm, !onDesktop()) : await ringWords($, ring, now)))
    return
  }
  S.call = { who, mimey: false, says: null, topics: [], dialUntil: S.tick, ring, until: now + RING_MS, relay: null, relayUntil: S.tick, berry: null, elm }
  toast($, '📞 ' + t(RINGING[who]))
  S.tabsDirty.add('main')
}
const RINGING = { oak: 'Professor Oak is calling!', kurt: 'Kurt is calling!', elm: 'Professor Elm is calling!', mom: 'Mom is calling!' }
// The call due to ring, as the calls stand: 'kurt', 'back', 'birthday', Elm's, 'night', or null;
// Kurt's as Celebi's story stands in the store, which another session may have moved on; Elm's,
// as his line stands, by day or for a debug try
async function ringDue($, calls, now) {
  if (!S.cozy && !isNight(now) && isJohtoChampion() && kurtCallDue(celebiOf(await $.store.get(CELEBI_KEY)), true, now)) return 'kurt'
  if (calls.back !== null && now >= calls.back && !isNight(now)) return 'back'
  if (isBirthday(now) && calls.birthday !== new Date(now).getFullYear()) return 'birthday'
  const elm = !isNight(now) || S.alphDebug ? elmRingDue() : null
  if (elm) return elm
  return isNight(now) && calls.night !== dayKey(now) && (await nightTurns($, now)) >= NIGHT_TURNS ? 'night' : null
}
// Your birthday as /pokemon birthday saved it
const isBirthday = (now) => isBirthdayOn(S.birthday, now)
async function nightTurns($, now) {
  return Number(tallyFor(await $.store.get(DAY_KEY), now).turns) || 0
}
// What a call coming in says once picked up, Oak's with his topics
async function ringWords($, ring, now) {
  if (ring === 'night') return momNight(clockTime(now))
  if (ring === 'birthday') return momBirthday()
  if (ring === 'kurt') return kurtWords(S.celebi)
  if (elmKindOf(ring)) return elmCallWords(elmKindOf(ring))
  const topics = await oakFacts($)
  if (S.call?.ring === 'back') S.call = { ...S.call, topics: topics.slice(1) }
  return oakCallingBack(topics[0] ?? null)
}
let answering = false
export async function answer($) {
  const ring = S.call?.ring
  if (!ring || answering) return
  answering = true
  try {
    const now = await $.clock.now()
    const says = await ringWords($, ring, now)
    // Let go or run out meanwhile, nothing to pick up
    if (S.call?.ring !== ring) return
    // Oak's call back counted as his call, now it's heard
    await saveCalls($, (fresh) => ({ ...talked(fresh), ...(ring === 'back' ? { oak: now } : {}) }))
    if (S.call?.ring !== ring) return
    S.call = { ...S.call, says, ring: null, until: S.nowMs + TALK_MS }
    S.tabsDirty.add('main')
  } finally {
    answering = false
  }
}

// Each tick: the row drawn again as a call is picked up, and a call let go once it has rung RING_MS
// unanswered, or been left TALK_MS untouched
export function stepCall($) {
  if (S.call === null) return
  if (S.tick === S.call.dialUntil || S.tick === S.call.relayUntil) S.tabsDirty.add('main')
  if (S.call.until === null || S.nowMs <= S.call.until) return
  kurtUnheard($)
  hangUp()
}
// Kurt's words, his call rung out or put off unheard, come as a toast, as the GS Ball's way to the
// shrine is in them
function kurtUnheard($) {
  if (S.call?.ring === 'kurt') toast($, '📞 ' + callerName('kurt') + ': ' + kurtWords(S.celebi))
}

// The call's row: who is on the line, their words, a moment of ringing first, and its buttons
export function callView() {
  const call = S.call
  if (!call) return null
  const dialing = S.tick < call.dialUntil
  const relaying = !dialing && call.relay !== null && S.tick < call.relayUntil
  const talking = !dialing && !relaying
  const berry = call.berry ? [{ key: 'call-berry', label: '🍓 ' + t('Send Mom a berry') }] : []
  // Elm's call, once he has asked, answered by helping or not
  const asked = !call.ring && call.elm ? elmCallButtons(call.elm) : null
  const buttons = call.ring
    ? [{ key: 'call-answer', label: '📞 ' + t('Answer'), primary: true }, { key: 'call-decline', label: t('Not now') }]
    : (asked ?? [...(talking && call.topics.length > 0 ? [{ key: 'call-more', label: t('Another topic') }] : []), ...(talking ? berry : []), { key: 'call-hangup', label: t('Hang up') }])
  const says = call.ring ? '📞 ' + t('Ring ring!') : dialing ? '📞 ' + t('Calling…') : relaying ? call.relay.says : call.says
  // Sized for the longest words the call can show: those picked up, who picks up first, each topic
  // to come, and Mom's thanks for a berry, so the row keeps its size through the call
  const thanks = call.berry && call.says ? call.says + ' ' + berryThanks(call.berry, withArticle(call.berry)) : ''
  const sized = { says: [thanks, call.relay?.says ?? '', ...call.topics, call.says ?? says].reduce((a, b) => (b.length >= a.length ? b : a)), labels: call.ring || asked ? buttons.map((b) => b.label) : [...(call.topics.length > 0 ? [t('Another topic')] : []), ...berry.map((b) => b.label), t('Hang up')] }
  return { caller: dialing ? (call.dialed ?? call.who) : relaying ? call.relay.who : call.mimey ? 'mimey' : call.who, says, buttons, sized }
}
// The contacts: Oak's and Mom's buttons, the day's others not called yet, a leader by 🏟, Blue by
// 🆚, and Oak's and Mom's line while they're not free
const iconOf = (key) => (CONTACTS[key].rival ? '🆚' : CONTACTS[key].gym ? '🏟' : '👤')
export function phoneView() {
  const calls = S.calls ?? callsOf(null)
  const others = availableOf(calls, S.nowMs).map((key) => ({ key: 'call-' + key, label: iconOf(key) + ' ' + contactName(key) }))
  const contacts = [{ key: 'call-oak', label: '👴 ' + t('Professor Oak') }, { key: 'call-mom', label: '👩 ' + t('Mom') }, ...others]
  const waits = ['oak', 'mom'].map((who) => [who, waitOf(calls, who, S.nowMs)]).filter(([, ms]) => ms > 0)
  return { contacts, waits }
}

// The phone's buttons: the corner's 📞 answering a call coming in, hanging up one on the line, or
// opening the contacts and closing them
export async function pressPhone($, key) {
  if (key === 'phone') {
    // What the press meant as it came, so two at once don't undo each other
    const opening = !S.phoneOpen
    await seeOptions($, [PHONE_OPTION])
    if (S.call?.ring) return answer($)
    if (S.call) return hangUp()
    if (opening) await drawToday($, await $.clock.now())
    S.phoneOpen = opening
    S.tabsDirty.add('main')
    return
  }
  if (key === 'call-decline') kurtUnheard($)
  if (key === 'phone-close' || key === 'call-hangup' || key === 'call-decline') return hangUp()
  if (key === 'call-more') return nextTopic()
  if (key === 'call-berry') return sendBerry($)
  if (key === 'call-answer') return answer($)
  if (key.startsWith('call-')) return placeCall($, key.slice('call-'.length))
}

// /pokemon call oak, mom, or one of the day's others by key: the call placed, and what was said;
// with no one named, or one not around today, who can be called
const NAMED = { oak: 'oak', mom: 'mom', mama: 'mom' }
export async function callCommand($, typed) {
  const now = await $.clock.now()
  await drawToday($, now)
  const today = availableOf(await savedCalls($), now)
  const who = Object.hasOwn(NAMED, typed) ? NAMED[typed] : today.includes(typed) ? typed : null
  // Each by the key to type, their name beside it where it differs
  const list = ['oak', 'mom', ...today.map((key) => (contactName(key).toLowerCase() === key ? key : key + ' (' + contactName(key) + ')'))].join(', ')
  if (!who && isContact(typed) && S.cozy) return { text: t('Cozy mode keeps Mom and Professor Oak alone on the phone.') }
  if (!who && isContact(typed)) return { text: t("{who} isn't around today. Try again tomorrow! Today: {list}.", { who: contactName(typed), list }) }
  if (!who) return { text: t('Call whom? /pokemon call {list}.', { list }) }
  if (S.call?.ring) return { text: t('{who} is calling you right now: answer with the 📞 first.', { who: callerName(S.call.who) }) }
  await seeOptions($, [PHONE_OPTION])
  // Another call being placed, or a contact gone meanwhile, as at midnight or by another session's call
  if (placing) return { text: t('A call is being placed already.') }
  if (!(await placeCall($, who))) return { text: t("{who} isn't around today. Try again tomorrow! Today: {list}.", { who: callerName(who), list }) }
  const { relay, mimey, says } = S.call
  const text = (relay ? '📞 ' + callerName(relay.who) + ': ' + relay.says + '\n' : '') + '📞 ' + callerName(mimey ? 'mimey' : S.call.who) + ': ' + says
  // Off the desktop, or with the pane out of sight, the call has no row to show in
  if (!onDesktop() || !S.paneShown) S.call = null
  return { text }
}
