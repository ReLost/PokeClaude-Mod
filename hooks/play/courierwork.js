// The couriers in your room as the save keeps them: a Flying mon from your Box flying errands for you
// out of Cozy mode, taking turns, picked by hand, or none, tiring by the work it flies through and
// resting; a turn's work by it, Mom's parcel, an errand's step, the day's scouting, and a postcard
// now and then; one of the top rank sent once a day to find a mon you name; and the couriers in
// words, as the room's tab and /pokemon courier tell them.
import { betterParcel, parcelItem } from '../calls.js'
import { betterParcelOdds, COURIER_JOBS, COURIER_KNACKS, COURIER_ROLES, courierWorkOf, ERRAND_LEG_MS, legsOn, morningCome, morningMon, PARCEL_AFTER_MS, POSTCARD_GIFTS, POSTCARD_LEG_MS, POSTCARD_LINES, scoutable, scoutsFor, todayOf } from '../courierwork.js'
import { dayKey } from '../dates.js'
import { dayStill } from '../workdays.js'
import { encounterOf, isCaught, wildForm } from '../dex.js'
import { ERRANDS, errandStepsLeft } from '../errands.js'
import { t } from '../i18n.js'
import { displayName, withArticle } from '../names.js'
import { nameOf } from '../records.js'
import { isGhostHere, placeWildAnyTime, visitNow } from '../routes.js'
import { pinkAt, PROTECTED } from '../orange.js'
import { S } from '../state.js'
import { weightedPick } from '../weighted.js'
import { giveOrOwe } from './bag.js'
import { parcelFlown, phoneOpen } from './calling.js'
import { errandEvent } from './errands.js'
import { helpersOf, movedOn, registerJob, rolesStanding } from './jobs.js'
import { isRolePress, roleCommand, roleView } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, roleWorked, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { tabChangedAlone } from './panes.js'
import { smallToast } from './toasts.js'
import { ROOM_PANE_ID } from './paneids.js'
import { roomFolds } from './roomfolds.js'
import { restoreSettled } from './saving.js'
import { COURIER_WORK_CLAIM_KEY, COURIER_WORK_KEY, DEBUG_KEY, DEX_KEY } from '../storekeys.js'

const jobName = (role) => 'room-' + role
// The mons that may fly: of its kinds, in your Box, out of your party, and the rest play/jobs.js asks
const couriers = (role = 'flying') => helpersOf(jobName(role), COURIER_JOBS[role])
for (const role of COURIER_ROLES) registerJob(jobName(role), () => S.courierWork?.roles[role])

// Whether the couriers fly: once the phone is open, as they bring what it does, and out of Cozy
// mode, which sets your room aside
export const couriersOn = () => !S.cozy && phoneOpen()

// The couriers' work as saved, kept as this session last read it
export async function readCourierWork($) {
  return readWork($, COURIER_WORK)
}

// The one flying as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none in Cozy mode; the room drawn again as it changes or rests
const roleOf = (role) => ({ job: jobName(role), core: COURIER_JOBS[role], state: S.courierWork?.roles[role] })
export function settleCouriers() {
  const { working, resting } = rolesStanding(COURIER_ROLES, S.courierWork && couriersOn() ? COURIER_ROLES : [], roleOf)
  if (working.flying === S.courierWorking && resting === S.courierResting) return
  S.courierWorking = working.flying
  S.courierResting = resting
  tabChangedAlone(ROOM_PANE_ID)
}
// The one flying now, or null
export const courierNow = () => (couriersOn() ? S.courierWorking : null)

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const COURIER_WORK = { name: 'courierWork', key: COURIER_WORK_KEY, claimKey: COURIER_WORK_CLAIM_KEY, of: courierWorkOf, settle: settleCouriers }
function changeCourierWork($, change) {
  return changeWork($, COURIER_WORK, change)
}

// A mon's kind in words, with its article as English has it
const monWords = (key) => ({ an: withArticle(displayName(key)), mon: displayName(key) })
// The errands' people you met, as a postcard comes from one of them
const metPeople = () => Object.keys(S.errands ?? {}).filter((key) => ERRANDS[key])
// Today's place's mons a courier may scout, at any time of day as it leads the one it found your
// way, as wild keys for this Pokédex, none a ghost the Silph Scope would have to tell; none of
// Pinkan Island's, protected there, nor while debug's /pokemon place tries another place, which saves nothing
const scoutableHere = (dex) => {
  const place = S.placeTried === null ? visitNow() : null
  return place && !pinkAt(place) ? scoutable(placeWildAnyTime(place, dex)).filter((key) => !isGhostHere(key)) : []
}

// The day flown on, the courier and its work given: the day's first turn scouting today's place,
// Mom's parcel due once it flew far enough, and its legs flown toward an errand and a postcard,
// each kept short of done while it has none to bring. A day saved later than today, as a clock set
// back has it, is the day still, so nothing comes twice, unless further ahead than tomorrow.
function flownOn(work, { name, flown, dex, today: now }) {
  const today = dayStill(work.day?.key, now) ? work.day.key : now
  const was = todayOf(work, today)
  const day = { ...was, flown: was.flown + flown, by: was.by ?? name }
  if (work.day?.key !== today) day.mon = morningMon(scoutableHere(dex), (key) => isCaught(dex[key]), Math.random())
  const parcel = !was.parcel && day.flown >= PARCEL_AFTER_MS
  const legs = legsOn(work.legs, name, flown)
  const errands = Math.min(legs.errands, errandStepsLeft(S.errands ?? {}))
  const postcards = metPeople().length > 0 ? Math.min(1, legs.postcards) : 0
  const kept = { errand: errands < legs.errands ? ERRAND_LEG_MS - 1 : legs.legs.errand, postcard: postcards < legs.postcards ? POSTCARD_LEG_MS - 1 : legs.legs.postcard }
  return { work: { ...work, legs: kept, day: { ...day, parcel: was.parcel || parcel, delivered: was.delivered || postcards > 0 } }, parcel, errands, postcards, scouted: work.day?.key !== today ? day.mon : null, today }
}

// A turn's end, its work's time given: the one flying tiring by it, the next stepping in as it does,
// the day flown on and the work saved; then what it brought: Mom's parcel, an errand's step, a
// postcard, and the day's scouting, each told in the Journal, and a rank it reached
export async function couriersTurn($, workMs) {
  if (!(workMs > 0) || !couriersOn() || couriers().length === 0 || !(await restoreSettled($))) return
  const today = dayKey(S.nowMs)
  // The Pokédex for the day's first turn's scouting alone
  const dex = S.courierWork?.day?.key === today ? {} : ((await $.store.get(DEX_KEY)) ?? {})
  const flew = await roleWorked($, COURIERS_JOB, { role: 'flying', amount: workMs, more: (work, name, flown) => flownOn(work, { name, flown, dex, today }) })
  if (!flew) return
  await broughtBy($, flew.name, flew)
  if (flew.risen) note($, 'quest', '🪽 ' + t('{name} rises to {rank} among your couriers!', { name: nameOf(flew.name), rank: t(flew.risen.name) }))
}
// What a courier brought on a turn, told in the Journal
async function broughtBy($, name, { parcel, errands, postcards, scouted, today }) {
  // A backup put back since the work was saved holds none of it, so nothing is brought into it
  if (!(await restoreSettled($))) return
  const courier = nameOf(name)
  if (scouted) note($, 'wild', '🌅 ' + t('{name} scouted {place} today: {an} is about, and comes by more often.', { name: courier, place: visitNow()?.name ?? '', ...monWords(scouted) }))
  if (parcel) {
    const item = await parcelFlown($, () => (Math.random() < betterParcelOdds(name) ? betterParcel(Math.random) : parcelItem(Math.random)), today)
    if (item) note($, 'gift', '📦 ' + t("{name} flew home and brought Mom's parcel.", { name: courier }))
    if (item) await delivered($, today)
  }
  for (let i = 0; i < errands; i++) {
    const key = await errandEvent($, 'courier')
    if (!key) break
    note($, 'errand', '🗺️ ' + t('{name} ran an errand for {who}.', { name: courier, who: t(ERRANDS[key].who) }))
  }
  if (postcards > 0) await postcardFrom($, courier)
}
// The mailbox's flag up, as a courier brought something on the day it flew
async function delivered($, today) {
  await changeCourierWork($, (work) => (work.day?.key === today && !work.day.delivered ? { ...work, day: { ...work.day, delivered: true } } : null))
}
// A postcard from one of the people you met, with a little something
async function postcardFrom($, courier) {
  const people = metPeople()
  if (people.length === 0) return
  const errand = ERRANDS[people[Math.floor(Math.random() * people.length)]]
  const item = weightedPick(POSTCARD_GIFTS, Math.random)
  const line = t(POSTCARD_LINES[Math.floor(Math.random() * POSTCARD_LINES.length)], { place: errand.at })
  note($, 'gift', '✉️ ' + t('{name} brought a postcard from {who}: “{line}”', { name: courier, who: t(errand.who), line }))
  await giveOrOwe($, item, t('with the postcard'))
}

// The day's mon a courier scouted, in place of one by chance as often as the courier's speed and
// knack have it, while it is one of the place's, dex the Pokédex as saved, or null; a wild pick as
// spawning makes one
export function morningPick(dex) {
  const mon = couriersOn() ? morningCome(S.courierWork?.day, { today: dayKey(S.nowMs), here: () => scoutableHere(dex), random: Math.random }) : null
  return mon ? encounterOf(wildForm(mon, Math.random)) : null
}

// The couriers of the top rank that may be sent today to find a mon you name, none once one was;
// any of them, of any rank, for this session once debug's /pokemon courier test asked for it
const scoutToday = () => (S.courierWork?.scout?.key === dayKey(S.nowMs) ? S.courierWork.scout : null)
// Whether today's scout was sent, as one saved for a later day, a clock set back, counts too
const scoutSent = (scout) => dayStill(scout?.key, dayKey(S.nowMs))
export const scoutsNow = () => (couriersOn() && S.courierWork && !scoutSent(S.courierWork.scout) ? couriers().filter((name) => S.courierAnyRank || scoutsFor(S.courierWork.roles.flying, name)) : [])
// A courier sent to find a mon of today's place, the best of those that may go: as { sent, mon },
// the scout sent or null as none may go now, and the mon's key or null as it isn't one of the place's
export async function sendScout($, typed) {
  const dex = (await $.store.get(DEX_KEY)) ?? {}
  const key = scoutableHere(dex).find((one) => one === typed || displayName(one).toLowerCase() === typed.toLowerCase())
  if (!key) return { sent: null, mon: null }
  let sent = null
  const work = await changeCourierWork($, (saved) => {
    sent = null
    const by = scoutsNow()[0]
    if (!by || scoutSent(saved.scout)) return null
    sent = { key: dayKey(S.nowMs), mon: key, by, came: false }
    return { ...saved, scout: sent }
  })
  tabChangedAlone(ROOM_PANE_ID)
  return { sent: work ? sent : null, mon: key }
}
// Why no courier went: none may go now, or the mon isn't about
const unsent = (mon, typed) => (mon ? t('No courier may scout for you today.') : t("{mon} isn't about at {place} today.", { mon: typed, place: visitNow()?.name ?? '' }))
// Whether a courier sent today is still out finding its mon
export const scoutOut = () => couriersOn() && scoutToday()?.came === false
// The mon a courier was sent to find, as the next wild mon to come while it is one of the place's,
// dex the Pokédex as saved: a wild pick as spawning makes one, marked scouted with its scout's day,
// or null
export function scoutedPick(dex) {
  const sent = scoutToday()
  return scoutOut() && scoutableHere(dex).includes(sent.mon) ? { ...encounterOf(wildForm(sent.mon, Math.random)), scouted: sent.key } : null
}
// The scout's mon marked come as it shows, by one session only, as two may show it at once: the
// scout of the day the pick was marked scouted, so one shown just past midnight still counts, as
// saved, or null as another session marked it first or a claim was lost. With came false, the mark
// undone, as one marked that couldn't show after all.
export async function scoutCame($, came = true, scouted = null) {
  const was = typeof scouted === 'string' ? scouted : scoutToday()?.key
  let found = null
  const work = await changeCourierWork($, (saved) => {
    found = was && saved.scout?.key === was && saved.scout.came !== came ? saved.scout : null
    return found ? { ...saved, scout: { ...found, came } } : null
  })
  return work && found
}
// The scout's mon shown, told in the Journal
export function scoutLed($, scout) {
  note($, 'wild', '🔭 ' + t('{name} found {an} and led it your way!', { name: nameOf(scout.by), ...monWords(scout.mon) }))
}

// A courier evolved flies on as what it became, the day's scouting and a scout sent its own still;
// become a kind that flies no errands, its day's scouting brings no more, as morningCome has it,
// and the mon it was sent to find still comes, led by what it became
const movedBy = (one, from, into) => (one?.by === from ? { ...one, by: into } : one)
export async function couriersMoved($, from, into) {
  await changeCourierWork($, (work) => {
    const moved = withRole(work, 'flying', movedOn(COURIER_JOBS.flying, work.roles.flying, from, into)) ?? work
    const [day, scout] = [movedBy(work.day, from, into), movedBy(work.scout, from, into)]
    return moved === work && day === work.day && scout === work.scout ? null : { ...moved, day, scout }
  })
}

// The couriers as the room's tab shows them, as play/jobroles.js has a role's view
export async function courierRoles($) {
  await readCourierWork($)
  return COURIER_ROLES.map((role) => roleView({ job: jobName(role), core: COURIER_JOBS[role], state: S.courierWork.roles[role], role, helping: couriers(role), working: S.courierWorking ?? null }))
}
// The scouting as the room's tab tells it: who may go and today's place's mons to pick from, or the
// one sent today; dex the Pokédex as saved
export function scoutView(dex) {
  const sent = scoutToday()
  if (sent) return { sent, by: [], mons: [] }
  const mons = scoutsNow().length > 0 ? scoutableHere(dex) : []
  return { sent: null, by: mons.length > 0 ? scoutsNow() : [], mons }
}
export const scoutLine = (view) =>
  view.sent
    ? '🔭 ' + t(view.sent.came ? '{name} led {an} your way today.' : '{name} is out finding {an}: the next wild mon to come.', { name: nameOf(view.sent.by), ...monWords(view.sent.mon) })
    : view.by.length > 0
      ? '🔭 ' + t('{name} can find a mon of {place} for you today: the next wild mon to come.', { name: nameOf(view.by[0]), place: visitNow()?.name ?? '' })
      : null

// The couriers as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of four
const KNACKS = { parcel: '📦 Parcels', errand: '🗺️ Errands', morning: '🌅 Scouting', postcard: '✉️ Postcards' }
export const COURIER_BOARD = {
  prefix: 'room-courier',
  cores: COURIER_JOBS,
  roles: {
    flying: {
      icon: '🪽',
      name: 'Couriers',
      does: "Mom's parcel comes without a call, the errands move on, today's place is scouted, and postcards come now and then.",
      acts: 'Flying for you now: {name} {bar}',
      could: 'A Flying mon in your Box, out of your party, could fly errands for you.',
      register: "📒 Couriers' register {n}/{all}",
      missing: '{n} more Flying kinds still to find for the register.',
      missingOne: 'One more Flying kind still to find for the register.',
      powerMark: '💨',
      staminaMark: '🪽',
      marks: '💨 speed · 🪽 wings · 😴 rest · 🎯 knack',
      sorts: { power: '💨 Speed', stamina: '🪽 Wings', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: COURIER_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from your room; it flies again once it can.',
    stepsIn: 'A courier steps in with the next turn.',
    resting: '{name} is resting; the errands wait meanwhile.',
    awayShort: 'away from your room',
    keeps: '{name} keeps to the errands now, resting as it tires.',
    helps: '{name} flies errands for you now.',
    cannot: "{mon} can't fly errands now: a Flying mon in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon courier <mon> picks one by hand, /pokemon courier none does without.',
      manual: '✋ Picked by hand; /pokemon courier auto has them take turns, /pokemon courier none does without.',
      none: '🚫 No courier: /pokemon courier auto has them take turns, or /pokemon courier <mon> picks one.',
    },
  },
}

// The couriers' job as play/jobwork.js picks them and presses for them
const COURIERS_JOB = { board: COURIER_BOARD, roles: COURIER_ROLES, cores: COURIER_JOBS, jobName, helping: couriers, work: COURIER_WORK, pane: ROOM_PANE_ID }

// The couriers' presses in the room's tab: their helpers picked so, one picked, their register
// folded, or sorted, and a courier sent scouting
export const SCOUT_PRESS = 'room-courier-scout:'
export const isCourierPress = (key) => isRolePress(COURIER_BOARD, key) || key.startsWith(SCOUT_PRESS)
export async function pressCourierTab($, key) {
  if (!couriersOn()) return
  if (key.startsWith(SCOUT_PRESS)) return scoutPressed($, key.slice(SCOUT_PRESS.length))
  return pressHelpers($, COURIERS_JOB, key, { folds: roomFolds(), sortKey: 'couriersRegisterSort' })
}
// /pokemon courier: the couriers, how they're picked, one picked by hand, their register, or one of
// the top rank sent to find a mon
export async function courierCommand($, typed) {
  const asked = typed.toLowerCase()
  if (asked === 'scout' || asked.startsWith('scout ')) return { text: await scoutCommand($, typed.slice('scout'.length).trim()) }
  if (asked === 'test' && (await $.store.get(DEBUG_KEY)) === true) {
    S.courierAnyRank = true
    tabChangedAlone(ROOM_PANE_ID)
    return { text: 'Debug: any courier may scout for a mon in this session, once a day as ever.' }
  }
  const acts = { view: async () => (await courierRoles($))[0], setMode: (mode) => setHelperMode($, COURIERS_JOB, 'flying', mode), pick: (name) => pickHelper($, COURIERS_JOB, 'flying', name) }
  return roleCommand(COURIER_BOARD, 'flying', { asked, typed }, acts)
}
// A courier sent from its button, a word as none went
async function scoutPressed($, key) {
  const { sent, mon } = await sendScout($, key)
  if (!sent) smallToast($, '🔭 ' + unsent(mon, displayName(key)))
}
async function scoutCommand($, typed) {
  await readCourierWork($)
  const view = scoutView((await $.store.get(DEX_KEY)) ?? {})
  if (view.sent) return scoutLine(view)
  if (pinkAt(visitNow())) return t(PROTECTED)
  if (view.by.length === 0) return t('A courier of the top rank, a Sky courier, can find a mon for you once a day.')
  const choices = t('Today: {mons}.', { mons: view.mons.map(displayName).join(', ') })
  if (!typed) return [scoutLine(view), choices].join('\n')
  const { sent, mon } = await sendScout($, typed)
  return sent ? scoutLine({ sent, by: [], mons: [] }) : mon ? unsent(mon) : unsent(null, typed) + '\n' + choices
}
