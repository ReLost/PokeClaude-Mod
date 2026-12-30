// Wild mons coming: the encounter gate every session shares, the special mons a moment or
// a state of things brings, a runaway coming back, the event's greeting, and /pokemon wild
// and event.

import { buddyBattleFits } from '../buddy.js'
import { researchShiny, shinyRoll } from '../research.js'
import { RUNAWAY_BACK_MS, TICK_MS } from '../constants.js'
import { dailyPick, isDailyDue } from '../daily.js'
import { ALL_LEGENDARY, BIRDS, comesWild, encounterOf, finalFormOf, isCaught, metLevel, pickWild, wildWith } from '../dex.js'
import { runawayFoe } from '../encounter.js'
import {
  activeCalendarEvent, activeEvent, disguised, encounterPick, eventPick, isLaprasTime, legendLevelOf, MEW_TURNS, nextEvent, SNORLAX_LEVEL, specialPick, twiceAsShiny,
} from '../events.js'
import { DOZE_STAGE } from '../fatigue.js'
import { SPRITES } from '../frames.js'
import { battleFits, wildAt } from '../layout.js'
import { displayName } from '../names.js'
import { downReply, nameOf } from '../records.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { hasRunAway, isAsleep, isDown, isTuckedIn, stripTaken } from '../status.js'
import { GLYPHS, isFull, openLetters, SIGNS, signsOpen } from '../unown.js'
import { letterKey } from '../unown-art.js'
import { anyWild, firstRound, isGhostHere, journeyRegion, placeIndex, placeLegend, placeNow, placeWild, pityOf, surfLapras, visitIndex, visitNow, visitRegion, wildPool } from '../routes.js'
import { legendPlace, legendsFree, luckOf, missesOf, restOf } from './legends.js'
import { fleesFirst, roamerPick } from '../roaming.js'
import { storyNow } from '../stories.js'
import { isOpen } from '../trainerlevel.js'
import { isDownpour, skyOf } from '../weather.js'
import { runOnHost } from './host.js'
import { birdsOf, keepBirdsDue, onceADay, takeBird } from './birds.js'
import { isMoonNight, moonNight, moonPick } from '../moon.js'
import { newWild } from '../wild.js'
import { followerOf } from '../gardenguests.js'
import { gardenWorkOf, NIGHT_KINDS } from '../gardenwork.js'
import { nightOdds } from './gardenwork.js'
import { guestFollowed } from './garden.js'
import { logOnce } from './errors.js'
import { chainPick, markNewKind } from './chaining.js'
import { chainRolls } from '../chain.js'
import { fetchedSprite } from './fetching.js'
import { note } from './journaling.js'
import { smallToast } from './toasts.js'
import { focusOn } from '../focus.js'
import { inPast } from '../past-art.js'
import { pinkAt } from '../orange.js'
import { grovePick } from '../islandlife.js'
import { claimGrove } from './islands.js'
import { givePresent, yearDone } from './presents.js'
import { isChampion } from './league.js'
import { freshen, restoreSettled, saveRecords } from './saving.js'
import { markId } from './sessions.js'
import { hasKey } from '../keyitems.js'
import { spiritPick, startTrainer, storyEncounter } from './story.js'
import { morningPick, scoutCame, scoutedPick, scoutLed, scoutOut } from './courierwork.js'
import { storyOn } from '../story.js'
import { t } from '../i18n.js'
import { dayKey, shortDate } from '../dates.js'
import { ABRA_DAY_KEY, ASK_BIRTHDAY_KEY, BIRDS_DUE_KEY, BIRTHDAY_KEY, DEBUG_KEY, DEX_KEY, EVENT_SEEN_KEY, GARDEN_WORK_KEY, EVENT_SEEN_YEARS_KEY, FULL_MOON_KEY, LEGEND_LUCK_KEY, LEGEND_REST_KEY, MEW_AT_KEY, PORYGON_DAY_KEY, ROAD_BLOCK_KEY, STATS_KEY, TOOLS_SEEN_KEY, TURNS_TOTAL_KEY, WILD_AT_KEY } from '../storekeys.js'

const SPAWN_CHECK_TICKS = (30 * 1000) / TICK_MS
const FIRST_WILD_MS = 5 * 60 * 1000
// Till the first wild catch, which Lv. 2 waits for, the first encounter comes a minute into
// the work, so the first longer turn brings it
const FIRST_CATCH_MS = 60 * 1000
// Before the first wild catch, wild mons come plain: of the place's own pool, no moment's,
// legend's, or event's mon, and no Ditto in disguise, so the first catch is an easy one; the
// story, due at today's place, still meets you, and one of yours that ran away still comes back
const beforeFirstCatch = () => S.trainerLevel === 1
const WILD_EVERY_MS = [20 * 60 * 1000, 40 * 60 * 1000]
// With the Bicycle, the encounters come sooner
const BIKE_EVERY_MS = [15 * 60 * 1000, 30 * 60 * 1000]
// A wild mon at the level your Trainer level meets it at, or higher if it came higher, as a
// legend does, a Ditto in disguise at Ditto's; one of yours come back keeps its own
// A Ditto in disguise is met at the level of the mon it looks like, so its level gives nothing away
export const metPick = (pick) => (pick.runaway ? pick : { ...pick, level: Math.max(pick.level, metLevel(pick.key, S.trainerLevel ?? 1, Math.random)) })

// The wait until the next encounter, in ms
function nextWait() {
  const every = hasKey('bicycle') && S.bikeOn ? BIKE_EVERY_MS : WILD_EVERY_MS
  return Math.round(every[0] + Math.random() * (every[1] - every[0]))
}
// The first wild mon caught, the next comes at the usual pace, not the minute the first one's
// gate gave it, so no battle crowds the catch's Lv. 2; a gate another session claimed since, or
// one later already, is left as it is
export async function usualPace($) {
  const at = S.nowMs + nextWait()
  // The mons a moment brings, held back before the first catch, wait as long, rather than one
  // walking in over the catch's Lv. 2
  S.specialsFrom = at
  const gate = await $.store.get(WILD_AT_KEY)
  const me = await markId($)
  if (typeof gate?.at === 'number' && (gate.by !== me || gate.at >= at)) return
  await $.store.set(WILD_AT_KEY, { at, by: me })
}

// Every session shares one gate in the store, wildAt = { at, by }, so encounters come
// every 20 to 40 minutes of work however many sessions run. A session finding it due
// claims it with its token and checks on its next call that no other session's claim
// landed over its own before the mon shows up.
// How long a claimed pick waits to show while it can't
const CLAIM_KEEP_MS = 30 * 60 * 1000
// Where a claimed pick is met, with its region, so one claimed on a trip never comes at the place
// of the same number in the other: the trip's for one met on it, a ghost, a pink one, and a
// courier's scouted mon, the journey's else
const spotOf = (pick) => (pick.onTrip || pick.ghost || pick.scouted || pick.pink ? visitRegion() + ':' + visitIndex() : journeyRegion() + ':' + placeIndex())
// The Pokédex as saved, sound
const dexOf = (dex) => (dex && typeof dex === 'object' ? dex : {})

export async function maybeSpawn($) {
  if (S.tick - S.lastSpawnCheck < SPAWN_CHECK_TICKS) return
  S.lastSpawnCheck = S.tick
  // A pick claimed before focus began waits for its end, and one before a day in the past for its end
  if (focusOn() || inPast()) return
  const pick = S.claimedPick
  S.claimedPick = null
  // A pick that can't show now, a battle or a Bug on, the mon resting, waits for the next check,
  // up to CLAIM_KEEP_MS from its claim, so a legend caught or a day turned since never comes
  if (!S.turnRunning || stripTaken() || isTuckedIn() || isAsleep() || isDown()) {
    if (pick && S.nowMs - pick.claimedAt < CLAIM_KEEP_MS) S.claimedPick = pick
    return
  }
  const now = await $.clock.now()
  if (pick && !(now - pick.claimedAt < CLAIM_KEEP_MS)) return
  const gate = await $.store.get(WILD_AT_KEY)
  const me = await markId($)
  if (pick?.trainer) {
    // Your rival or Team Rocket come once no other session's claim landed over this one's
    if (gate?.by === me && !stripTaken() && !isDown() && storyOn()) await startTrainer($, pick.trainer)
    return
  }
  if (pick) {
    // A legend claimed here gives way to one another session brought since, the rest as saved;
    // one of your own that ran away is back whatever the legends do
    if (!pick.runaway && ALL_LEGENDARY.includes(pick.key) && restOf(await $.store.get(LEGEND_REST_KEY)) > 0) return
    // One of a place, its legend, its Snorlax, its Lapras, its ghost, or a courier's scouted mon,
    // comes only while you are still there, out of Cozy mode; a ghost the Scope now shows comes as
    // itself
    if ((pick.place || pick.ghost || pick.scouted || pick.pink) && pick.at !== spotOf(pick)) return
    if (pick.ghost && !isGhostHere(pick.key)) pick.ghost = false
    // The garden's visitor and a courier's scouted mon come out of Cozy mode only, and once a day:
    // marked come as they show, so one claimed here that never shows still comes later
    if ((pick.follows || pick.scouted) && S.cozy) return
    const visit = gate?.by === me && !stripTaken() && !isDown() ? visitOf(pick) : null
    if (visit && pick.follows) {
      if (!(await guestFollowed($, pick.mon, pick.follows))) return
      // The band looked at again after the mark, which may have waited on other writes; taken
      // meanwhile, the mark is undone, so the visitor still follows you later today
      if (stripTaken() || isDown() || S.cozy) {
        await guestFollowed($, pick.mon, pick.follows, false)
        return
      }
    }
    const led = visit && pick.scouted ? await scoutCame($, true, pick.scouted) : null
    if (visit && pick.scouted && !led) return
    if (led && (stripTaken() || isDown() || S.cozy)) {
      await scoutCame($, false, pick.scouted)
      return
    }
    if (visit) S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...visit }
    if (visit && pick.follows) smallToast($, '🌼 ' + t('The {mon} from your garden followed you!', { mon: displayName(pick.mon) }))
    if (led) scoutLed($, led)
    return
  }
  // A courier's scouted mon comes before a mon a moment brings and before your rival, as the next
  // wild mon to come
  // As the garden's visitor, only with a restore settled, as a scout can't be marked come till then
  const scouting = scoutOut() && (await restoreSettled($))
  const waiting = scouting ? scoutedPick(dexOf(await $.store.get(DEX_KEY))) : null
  const scoutWaits = Boolean(waiting && visitOf(waiting))
  // A mon a moment brings comes as it happens, not waiting on the gate
  const special = scoutWaits || beforeFirstCatch() || now < S.specialsFrom ? null : (grovePick() ?? (await specialFor($, now)))
  const specialVisit = special ? visitOf(special) : null
  if (specialVisit) return spawnSpecial($, await researchShiny($, special, Math.random), specialVisit)
  // One further ahead than the longest wait, as a clock set back after running ahead leaves, is
  // no gate, so the wild mons don't wait days on it
  if (typeof gate?.at !== 'number' || gate.at - now > WILD_EVERY_MS[1]) return $.store.set(WILD_AT_KEY, { at: now + (beforeFirstCatch() ? FIRST_CATCH_MS : FIRST_WILD_MS), by: me })
  if (now < gate.at) return
  // Your rival or Team Rocket, when the story has them due, come instead of a wild mon,
  // claimed as one is
  const trainer = scoutWaits ? null : await storyEncounter($, now)
  if (trainer) {
    await $.store.set(WILD_AT_KEY, { at: now + nextWait(), by: me })
    S.claimedPick = { trainer, claimedAt: now }
    return
  }
  const event = activeEvent(now)
  const seenDex = dexOf(await $.store.get(DEX_KEY))
  // The story's spirit at its place, a ghost or the Crystal Onix, comes before any wild mon, then the mon a courier was sent to find
  const plain = beforeFirstCatch()
  let spirit = spiritPick()
  let scouted = spirit || plain || !scouting ? null : scoutedPick(seenDex)
  let brought = spirit || plain || scouted ? null : encounterPick({
    downpour: isDownpour(),
    laprasTime: isLaprasTime(now),
    dex: seenDex,
    awake: !S.cozy && legendsFree(),
    random: Math.random,
  })
  const luck = luckOf(await $.store.get(LEGEND_LUCK_KEY))
  // The mon of the day comes once the Pokédex is open to show it
  const daily = isOpen('collection') ? dailyPick(seenDex, now, Math.random) : null
  // The random pool rolls its own shininess; a mon picked any other way takes the roll here
  let pooled = false
  let night = null
  let next =
    spirit ??
    scouted ??
    // One of yours that ran away comes back all the same
    (plain ? ((await runawayPick($, now)) ?? ((pooled = true), plainPick(seenDex))) : null) ??
    brought ??
    (await runawayPick($, now)) ??
    // A legend's day takes its odds before an event's, the full moon's, or Snorlax's mons
    legendHere(seenDex, luck) ??
    marked(eventPick(event, Math.random, (mon) => Boolean(SPRITES[mon]) && comesWild(mon, seenDex)), 'event') ??
    marked(moonPick(now, skyOf(now), Math.random, (mon) => Boolean(SPRITES[mon]) && comesWild(mon, seenDex)), 'moon') ??
    (await snorlaxHere($, now, seenDex)) ??
    laprasSurfing() ??
    (await gardenFollower($, now, seenDex)) ??
    daily ??
    // The mon a courier scouted today, now and then
    morningPick(seenDex) ??
    chainPick(seenDex, Math.random) ??
    // One of the night's wild mons, by night with the garden's night watch at its post, in place of
    // one by chance and picked from the pool as it is
    ((night = nightPick(seenDex)) ? ((pooled = true), night) : null) ??
    ((pooled = true), chancePick(seenDex))
  // The story's ghost, a courier's scouted mon, or a mon a reason brings that the band has no room
  // for gives way to one of the pool, so it never holds every wild mon back while the band stays
  // narrow; the scout still out, its mon coming once there is room
  if ((spirit || scouted || brought) && !visitOf(next)) {
    spirit = null
    scouted = null
    brought = null
    pooled = true
    next = chancePick(seenDex)
  }
  markDaily(next, seenDex, now)
  markNewKind(next, seenDex)
  // At the Pokémon Tower without the Silph Scope, its mons come as ghosts, never shiny
  // A ghost no one can tell, never a kind to tell apart by how long it stays
  if (!plain && !next.runaway && !brought && !next.daily && !next.follows && !next.place && isGhostHere(next.key)) {
    next.ghost = true
    delete next.newKind
  }
  const own = (twiceAsShiny(event, next.mon) ? 1 : 0) + (pooled || brought ? 0 : 1) + chainRolls(S.catchChain, next.key)
  if (!next.ghost && !next.spirit && (await shinyRoll($, next, seenDex, { own }))) next.variant = 'shiny'
  if (!visitOf(next)) return
  // Pinkan Island's own are pink and protected; one a reason brings, or a shiny, comes from elsewhere
  // in its own colors
  if (pooled && pinkAt(visitNow()) && !next.runaway && !next.daily && !next.ghost && next.variant !== 'shiny') markPink(next)
  if (!plain && !next.runaway && !brought && !next.daily && !next.follows && !next.place && !next.ghost && !next.scouted && !next.pink) Object.assign(next, disguised(next, Math.random, event?.dittoOdds))
  Object.assign(next, metPick(next))
  if (brought) next.story = storyNow(brought.mon, now)
  if (next.place) next.story = storyNow(next.mon, now, { place: next.place })
  next.at = spotOf(next)
  await $.store.set(WILD_AT_KEY, { at: now + nextWait(), by: me })
  next.claimedAt = now
  S.claimedPick = next
}

// The day's first visitor to your garden, following you once into the wild, as it may come wild,
// or null; Cozy mode, which sets the garden aside, has none. One too big for the band waits for
// room, the day's other mons coming meanwhile.
async function gardenFollower($, now, dex) {
  // None in a session that can't mark it come, as one whose reload after a restore failed
  const mon = S.cozy || !(await restoreSettled($)) ? null : followerOf(gardenWorkOf(await $.store.get(GARDEN_WORK_KEY)).guest, dayKey(now))
  const follower = mon && comesWild(mon, dex) ? { ...encounterOf(mon), follows: dayKey(now) } : null
  return follower && visitOf(follower) ? follower : null
}

// A pick of the day's species while it's still to catch, however it came, is the mon of the
// day, once the Pokédex is open to show it
function markDaily(pick, dex, now) {
  if (isOpen('collection') && !pick.runaway && !pick.spirit && isDailyDue(dex, now, pick.key)) pick.daily = true
}

// How long Claude thinks without a break for Abra to come, and Abra once a day at most, as
// abraDay keeps the day it came; with extended thinking a minute passes on most turns, so a
// minute alone had it come instead of nearly every other special mon; Porygon too once a day at
// most, as porygonDay keeps the day it came, however many new tools a day brings
// A main-loop call, read for the reasons a mon comes: the first use of an MCP tool or a
// skill, as the store keeps the ones seen
export const LONG_THOUGHT_MS = 3 * 60 * 1000
const TOOLS_SEEN_MAX = 300
export async function noteTool($, name, e) {
  const tool = name === 'Skill' ? 'skill:' + e.skill : name.startsWith('mcp__') ? name : null
  if (!tool) return
  const seen = await $.store.get(TOOLS_SEEN_KEY)
  const known = Array.isArray(seen) ? seen : []
  if (known.includes(tool)) return
  await $.store.set(TOOLS_SEEN_KEY, [...known, tool].slice(-TOOLS_SEEN_MAX))
  S.newToolDue = true
  S.newToolName = tool
}

// The special encounter due now, as events.js has them, if any
async function specialFor($, now) {
  // The legends' rest as saved, so one another session brought keeps them all away here too, the
  // same day, the wild pick after this one reading it as well
  S.legendRest = restOf(await $.store.get(LEGEND_REST_KEY))
  const dex = await $.store.get(DEX_KEY)
  const when = {
    sleepy: S.tiredness >= DOZE_STAGE,
    turns: Number(await $.store.get(TURNS_TOTAL_KEY)) || 0,
    mewAt: Number(await $.store.get(MEW_AT_KEY)) || MEW_TURNS,
    dex: dex && typeof dex === 'object' ? dex : {},
    snorlaxCame: S.snorlaxCame,
    newTool: S.newToolDue && (await $.store.get(PORYGON_DAY_KEY)) !== dayKey(S.nowMs),
    longThought: S.longThoughtDue && (await $.store.get(ABRA_DAY_KEY)) !== dayKey(S.nowMs),
    clean: S.tick - S.cleanSince >= CLEAN_MS / TICK_MS,
    dratiniCame: S.dratiniCame,
    oldFile: S.oldFileDue,
    // The birds the day's rain, heat wave, or focus session brought, read as saved once any is;
    // Cozy mode sets them aside, as it does the rest of the legends, Mew aside
    awake: !S.cozy && legendsFree(),
    resting: S.legendRest > 0,
    due: !S.cozy && S.birdsDue.length > 0 ? birdsOf(await $.store.get(BIRDS_DUE_KEY)) : [],
    firstRound: firstRound(),
    random: Math.random,
  }
  // Looking up a file's age runs git, so it waits until nothing else came
  const pick = specialPick(when)
  // A bird due that can't come, the legends asleep or resting, it caught or held back, is spent;
  // another special mon coming first, it waits on
  if (!pick && when.due.length > 0) await keepBirdsDue($, [])
  return pick ?? ((await dugIntoOldFile($, now)) ? specialPick({ ...when, due: [], oldFile: true }) : null)
}

// Two hours of work with no failed call, and a file a year untouched
const CLEAN_MS = 2 * 60 * 60 * 1000
const OLD_FILE_MS = 365 * 24 * 60 * 60 * 1000

// The most files a session asks git about before it starts over, and how long it waits
const CHECKED_FILES = 5000
const GIT_WAIT_MS = 5000

// The file a call read or edited, noted once the call went through, so a call refused leaves
// git nothing to look up; a network path (\\host\share, //host/share) is never one, as git
// opening it would reach that host
export function noteFile(e) {
  const file = e.file_path ?? e.notebook_path
  if (typeof file === 'string' && !/^[\\/]{2}/.test(file)) S.lastFile = file
}

// Whether the file last read or edited, looked up once, was last committed over a year ago
async function dugIntoOldFile($, now) {
  const file = S.lastFile
  if (!file || S.checkedFiles.has(file)) return false
  // Kept to a few thousand files a session
  if (S.checkedFiles.size >= CHECKED_FILES) S.checkedFiles.clear()
  S.checkedFiles.add(file)
  const dir = file.replace(/[\\/][^\\/]*$/, '') || '.'
  try {
    // A repo's own config may name programs for git to run, as a signature check or a file
    // monitor would, so those are turned off for the one log asked of it, and no remote is
    // reached, as a partial clone's missing objects would be fetched
    const argv = ['git', '--literal-pathspecs', '-c', 'core.fsmonitor=false', '-c', 'protocol.allow=never', '-C', dir, 'log', '--no-show-signature', '-1', '--format=%ct', '--', file]
    const { exitCode, stdout } = await runOnHost($, argv, { timeoutMs: GIT_WAIT_MS })
    const at = Number(stdout.trim()) * 1000
    S.oldFileDue = exitCode === 0 && at > 0 && now - at > OLD_FILE_MS
    if (S.oldFileDue) S.oldFile = { file, at }
  } catch {
    S.oldFileDue = false
  }
  return S.oldFileDue
}

// A special mon walks in. Snorlax comes once a session, and Mew, missed, comes again
// MEW_TURNS turns on.
async function spawnSpecial($, pick, visit) {
  const turns = Number(await $.store.get(TURNS_TOTAL_KEY)) || 0
  // A battle that began meanwhile, a gym's or the story's, keeps the strip; the special mon's
  // reason stays due for later
  if (stripTaken() || isDown()) return
  // A bird due comes in one session alone, the one taking it
  if (BIRDS.includes(pick.mon) && !(await takeBird($, pick.mon))) return
  // The grove's Snorlax too, coming once; the strip taken while it was marked come, it comes again
  if (pick.grove && !(await claimGrove($))) return
  if (pick.grove && (stripTaken() || isDown())) {
    S.groveOver = 'again'
    return
  }
  const story = storyNow(pick.mon, S.nowMs, pick.grove ? { place: pick.place } : { turns })
  S.wild = { ...newWild(metPick(pick), Math.floor(Math.random() * 0x7fffffff)), ...visit, ...(pick.asleep ? { asleep: true } : {}), story }
  if (pick.mon === 'snorlax' && !pick.grove) S.snorlaxCame = true
  if (pick.mon === 'dratini') S.dratiniCame = true
  if (pick.mon === 'porygon') {
    S.newToolDue = false
    await onceADay($, PORYGON_DAY_KEY)
  }
  if (pick.mon === 'abra') {
    S.longThoughtDue = false
    await onceADay($, ABRA_DAY_KEY)
  }
  if (['omanyte', 'kabuto', 'aerodactyl'].includes(pick.mon)) S.oldFileDue = false
  if (pick.mon === 'mew') await $.store.set(MEW_AT_KEY, turns + MEW_TURNS)
}

// A full moon tonight, told in the Journal once a night, by the session that saves it first
export async function noteFullMoon($, now) {
  const night = moonNight(now)
  if (!isMoonNight(now, skyOf(now)) || S.moonTold === night) return
  S.moonTold = night
  if ((await $.store.get(FULL_MOON_KEY)) === night) return
  await $.store.set(FULL_MOON_KEY, night)
  note($, 'moon', t('A full moon tonight. Clefairy and Jigglypuff come out under it.'))
}

// A pick made one of Pinkan Island's pink ones, no kind to catch nor to stay longer for
function markPink(pick) {
  pick.pink = true
  delete pick.newKind
}

// A pick marked with where it came from, or none
const marked = (pick, mark) => (pick ? { ...pick, [mark]: true } : null)

// Once a minute, whether a day turned since the session started or last looked, and if so the
// day's event said and its mons fetched, as a session starting that day has them
const EVENT_CHECK_TICKS = 60000 / TICK_MS
let eventDay = null
export function stepEventDay($) {
  if (S.tick % EVENT_CHECK_TICKS !== 0) return
  const today = dayKey(S.nowMs)
  const turned = eventDay !== null && today !== eventDay
  eventDay = today
  if (turned) announceEvent($).catch((err) => logOnce($, err))
}

// The event on now, said once a year as a session starts during it, and its mons that
// need a sprite past gen 1 fetched ahead
export async function announceEvent($) {
  const now = await $.clock.now()
  eventDay = dayKey(now)
  const event = activeEvent(now)
  if (!event) return
  for (const mon of event.mons) if (!SPRITES[mon]) await fetchedSprite($, mon)
  // The calendar's own beneath a birthday said and given too
  const beneath = activeCalendarEvent(now)
  await eventSaid($, event, now)
  if (beneath && beneath !== event) await eventSaid($, beneath, now, true)
}
// One beneath a birthday told without what it does, as the birthday's day is the birthday's
async function eventSaid($, event, now, beneath = false) {
  // An event that runs into the next year is said under the year it began
  const year = new Date(now).getFullYear() - (new Date(now).getMonth() + 1 < event.from[0] ? 1 : 0)
  if (!(await yearDone($, EVENT_SEEN_YEARS_KEY, EVENT_SEEN_KEY, event, year))) {
    const words = beneath ? t('{event} is on too!', { event: event.name }) : t('{event} is on! {about}.', { event: event.name, about: t(event.about) })
    smallToast($, event.icon + ' ' + words)
    note($, 'event', beneath ? words : t('{event} began: {about}', { event: event.name, about: t(event.about) }))
  }
  await givePresent($, event, year)
}

// /pokemon event: the event on now and until when, or the next one and when it starts
export async function eventCommand($) {
  if (!S.eventsOn) return { text: t('Events are off. /pokemon events turns them back on.') }
  const now = await $.clock.now()
  const event = activeEvent(now)
  if (event) return { text: event.icon + ' ' + t('{event}, until {date}: {about}.', { event: event.name, date: shortDate(event.to), about: t(event.about) }) }
  const next = nextEvent(now)
  return { text: t('No event on now. Next: {event}, from {date}.', { event: next.event.icon + ' ' + t(next.event.name), date: shortDate(next.event.from) }) }
}

// Whether the birthday picker asks for your birthday, kept in the store so it asks again
// after a reload, until saved or skipped
export async function askBirthday($, ask) {
  const answered = S.askBirthday && !ask
  S.askBirthday = ask
  await (ask ? $.store.set(ASK_BIRTHDAY_KEY, true) : $.store.delete(ASK_BIRTHDAY_KEY))
  // The question answered or skipped, a new trainer's first wild mon comes at once
  if (answered) await firstWildNow($).catch((err) => logOnce($, err))
}

// The first wild mon, brought at once as the birthday asked with the partner is answered or
// skipped, so a new trainer's start runs partner, birthday, first catch, and the catch's Lv. 2:
// a plain one of today's place, as every wild mon before the first catch is. The encounter gate
// is set a minute on, so one that gets away is followed on the first longer turn.
async function firstWildNow($) {
  // The answer, typed or pressed, woke a mon dozing from the quiet before it; one tucked in for
  // the night still sleeps, its first wild mon left to the work
  if (!beforeFirstCatch() || S.wild || stripTaken() || isTuckedIn() || isAsleep() || isDown() || focusOn()) return
  const dex = await $.store.get(DEX_KEY)
  const seenDex = dex && typeof dex === 'object' ? dex : {}
  const pick = plainPick(seenDex)
  const visit = visitOf(pick)
  if (!visit) return
  markNewKind(pick, seenDex)
  Object.assign(pick, metPick(pick))
  pick.at = spotOf(pick)
  await $.store.set(WILD_AT_KEY, { at: (await $.clock.now()) + FIRST_CATCH_MS, by: await markId($) })
  S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...visit }
  S.wanderTarget = null
}
// The question in words, for a terminal, which has no picker; presents wait for the Bag, so a
// party it is till then
export const birthdayQuestion = () =>
  isOpen('bag')
    ? t('🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party and a present, or /pokemon birthday skip.')
    : t('🎂 When is your birthday? /pokemon birthday 07-29 saves it, for a party, and a present once your Bag opens, or /pokemon birthday skip.')

// /pokemon birthday: the birthday saved; a day, month first like 12-03, saved as it; or off
export async function birthdayCommand($, wanted) {
  if (!wanted) return { text: S.birthday ? t('Your birthday is {date}. 🎂', { date: shortDate(S.birthday) }) : t('No birthday saved. /pokemon birthday 12-03 saves Dec 3.') }
  if (wanted === 'skip') {
    await askBirthday($, false)
    return { text: t('No birthday then. /pokemon birthday 07-29 saves one any time.') }
  }
  if (wanted === 'off') {
    S.birthday = null
    await $.store.delete(BIRTHDAY_KEY)
    return { text: t('Birthday forgotten.') }
  }
  const [, month, day] = (wanted.match(/^(\d{1,2})-(\d{1,2})$/) ?? []).map(Number)
  // A leap year's month lengths, so Feb 29 counts
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= new Date(2024, month, 0).getDate())) {
    return { text: t('Give the day month first, like /pokemon birthday 12-03 for Dec 3.') }
  }
  S.birthday = [month, day]
  // The picker in Settings starts at it too, so its Save never puts an older date back
  S.birthdayDraft = [month, day]
  await askBirthday($, false)
  await $.store.set(BIRTHDAY_KEY, S.birthday)
  return { text: t("Birthday saved: {date}. From the day before to the day after there's a party, and a present for you. 🎂", { date: shortDate(S.birthday) }) }
}

// Snorlax asleep across the road, the first encounter of a day at a place it blocks, as on
// Route 12 and Cycling Road in the games, once a day across the sessions: the day is kept
// under roadBlock as it shows up
async function snorlaxHere($, now, dex) {
  const place = placeNow()
  // Caught, it sleeps across no road again, as it came once in the games
  if (!place?.snorlax || isCaught(dex?.snorlax) || (await $.store.get(ROAD_BLOCK_KEY)) === dayKey(now)) return null
  const snorlax = { ...encounterOf('snorlax', SNORLAX_LEVEL), asleep: true, road: true, place: place.icon + ' ' + place.name }
  // One too big for the band waits for room, the day's other mons coming meanwhile
  return visitOf(snorlax) ? snorlax : null
}

// The plain wild mon before the first catch: one of today's place, where it has any, else any
export function plainPick(dex) {
  const place = visitNow()
  const here = place ? placeWild(place, dex) : []
  return pickWild(Math.random, here.length > 0 ? here : wildWith(anyWild(), dex))
}

// The wild mon that comes by chance: of today's place or any, and with the Super Repel, one
// of a species caught already is picked again one time in two, so new ones come more; the
// last form of its line now and then in its place, once the whole map has been gone round
function chancePick(dex, pool = () => wildPool(Math.random, dex)) {
  const pick = pickWild(Math.random, pool())
  const kept = hasKey('repel') && isCaught(dex[pick.key]) && Math.random() < 1 / 2 ? pickWild(Math.random, pool()) : pick
  // A Pokémon Tower ghost stays one, never a final form showing through
  return isGhostHere(kept.key) ? kept : finalFormOf(kept, { passes: S.tourPasses, dex }, Math.random)
}

// One of the night's wild kinds, as nightOdds has it, picked as one by chance is from those that may
// come now, the place's or any wild mon's; or null, none of them coming
const nightOf = (keys) => keys.filter((key) => NIGHT_KINDS.has(key))
export function nightPick(dex) {
  if (!(Math.random() < nightOdds()) || nightOf(wildWith(anyWild(), dex)).length === 0) return null
  return chancePick(dex, () => {
    const here = nightOf(wildPool(Math.random, dex))
    return here.length > 0 ? here : nightOf(wildWith(anyWild(), dex))
  })
}

// Surfing at a place with water, a Lapras now and then, with the place it came at
function laprasSurfing() {
  return surfLapras(Math.random) ? { ...encounterOf('lapras'), place: visitNow().icon + ' ' + visitNow().name, onTrip: true } : null
}

// That place's legendary mon, or a beast roaming there today, when its odds come up, with the
// place it came at; the pity of a place legend's missed days on the journey counting at the
// journey's place alone, not on a trip. A beast met for the first time flees at once.
function legendHere(dex, luck) {
  // None while the legends rest after one came
  if (S.legendRest > 0) return null
  const place = legendPlace()
  const pity = place === placeNow() ? pityOf(missesOf(luck, place?.legend)) : 1
  const mon = placeLegend(dex, isChampion(), Math.random, place, pity) ?? roamerPick(place, (key) => isCaught(dex[key]), Math.random)
  if (!mon) return null
  return { ...encounterOf(mon, legendLevelOf(mon)), place: place.icon + ' ' + place.name, ...(place !== placeNow() ? { onTrip: true } : {}), ...(fleesFirst(mon, dex) ? { flees: true } : {}) }
}

// The share of encounters that go to a buddy's row while a battle fits one
const BUDDY_VISITS = 1 / 3

// Where a foe comes, as the visit's to and buddy: now and then to a buddy's row, picked at
// random from those the battle fits, always when only they have room, and otherwise to
// the home mon's strip. Null when the battle fits nowhere.
// An Unown has room as each letter it may come as does, ! and ? too once the 26 are in, its letter
// picked only as it comes
const roomKeys = ({ mon, letter }) => (mon === 'unown' ? (letter ? [letter] : [...openLetters(), ...signsOpen(S.unown)]).map(letterKey) : [mon])
export function visitOf(pick) {
  const keys = roomKeys(pick)
  const roomy = S.buddies.filter((b) => keys.every((key) => buddyBattleFits(b, key, pick.variant)))
  const lead = keys.every((key) => battleFits(key, pick.variant))
  if (roomy.length > 0 && (!lead || Math.random() < BUDDY_VISITS)) return { to: 'buddy', buddy: roomy[Math.floor(Math.random() * roomy.length)].name }
  return lead ? { to: 'lead' } : null
}

const RUNAWAY_ODDS = 0.25

// The first encounter at least RUNAWAY_BACK_MS after a mon ran away is that mon, and after
// that it's one in RUNAWAY_ODDS until it's caught. Null for a wild mon as usual.
async function runawayPick($, now) {
  const saved = await $.store.get(STATS_KEY)
  if (!saved || typeof saved !== 'object') return null
  const back = Object.keys(saved).filter((name) => MONS.includes(name) && saved[name]?.ranAway && !saved[name].dead && now - saved[name].ranAway.at >= RUNAWAY_BACK_MS)
  if (back.length === 0) return null
  await freshen($, back)
  const unmet = back.find((name) => hasRunAway(name) && !S.stats[name].ranAway.met)
  if (unmet) return runawayFoe(unmet)
  const met = back.filter(hasRunAway)
  return met.length > 0 && Math.random() < RUNAWAY_ODDS ? runawayFoe(met[Math.floor(Math.random() * met.length)]) : null
}

// Once a mon that ran away has shown up, it's met, and later encounters are it only by chance
export async function metRunaway($, name) {
  await freshen($, [name])
  if (!hasRunAway(name) || S.stats[name].ranAway.met) return
  S.stats[name] = { ...S.stats[name], ranAway: { ...S.stats[name].ranAway, met: true } }
  await saveRecords($, [name])
}

// The hidden debug spawn, /pokemon wild [<mon>] [shiny] [pink] [buddy]. Null when debug is off,
// so it reads as an unknown option. A mon that ran away comes as itself, and buddy sends
// the foe to the first buddy's row it fits.
export async function wildCommand($, rest) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const words = rest.split(/\s+/).filter(Boolean)
  const name = words.find((word) => !['shiny', 'pink', 'buddy'].includes(word))
  // An Unown named comes as the letter named after it, any of the 28
  const letter = name === 'unown' ? words.find((word) => GLYPHS.includes(word)) : undefined
  if (name && !MONS.includes(name)) return { text: 'Unknown mon "' + name + '". See /pokemon list for every mon.' }
  if (SIGNS.includes(letter) && !isFull(S.unown)) return { text: 'Unown ! and ? come once all 26 letters are in your Unown Report.' }
  if (S.wild) return { text: 'A wild ' + displayName(S.wild.mon) + ' is already here.' }
  if (isTuckedIn()) return { text: nameOf(S.mon) + ' is asleep.' }
  if (isDown()) return downReply()
  if (name) await freshen($, [name])
  const own = name && hasRunAway(name) ? runawayFoe(name) : null
  const pick = own ?? metPick(name ? encounterOf(name) : pickWild(Math.random))
  if (words.includes('shiny')) pick.variant = 'shiny'
  if (letter) pick.letter = letter
  const dex = await $.store.get(DEX_KEY)
  markDaily(pick, dex && typeof dex === 'object' ? dex : {}, await $.clock.now())
  if (!own) markNewKind(pick, dex && typeof dex === 'object' ? dex : {})
  if (fleesFirst(pick.key, dex)) pick.flees = true
  if (words.includes('pink')) markPink(pick)
  const toBuddy = words.includes('buddy')
  const buddy = toBuddy ? S.buddies.find((b) => buddyBattleFits(b, pick.mon, pick.variant)) : null
  if (toBuddy && !buddy) return { text: 'No buddy row with room for a wild ' + displayName(pick.mon) + '. Pick a buddy, or widen or lengthen the pane.' }
  if (!toBuddy && !battleFits(pick.mon, pick.variant)) return { text: 'The band is too narrow for a wild ' + displayName(pick.mon) + '. Widen the pane and try again.' }
  S.wild = { ...newWild(pick, Math.floor(Math.random() * 0x7fffffff)), ...(buddy ? { to: 'buddy', buddy: buddy.name } : { to: 'lead' }) }
  S.wanderTarget = null
  return { text: 'A wild ' + displayName(pick.mon) + ' is on its way.' }
}
