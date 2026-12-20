// Sessions side by side: the records, the party, and the pick other sessions saved, read
// back on a beat; the meters while Claude Code was closed; sleep shared with the mon.

import { gateWaitOf } from '../gatewait.js'
import { seedOf } from '../ranchlayout.js'
import { ruinsOpen } from '../ruins.js'
import { readRanchProgress } from './ranch.js'
import { readDig } from './ruinsdig.js'
import { readRuinsWork } from './ruinswork.js'
import { centerOn, readCenterWork } from './centerwork.js'
import { dojoOn, readDojoWork } from './dojowork.js'
import { iceOn, readIceWork } from './icework.js'
import { forgeOn, readForgeWork } from './forgework.js'
import { couriersOn, readCourierWork } from './courierwork.js'
import { readShownLast } from './jobs.js'
import { savedIncubator } from './labwork.js'
import { readGardenWork } from './gardenwork.js'
import { incubatorHelpersOn, readIncubatorWork } from './incubatorwork.js'
import { gardenOn } from './garden.js'
import { readOpen } from './folds.js'
import { canShowBuddy } from '../buddy.js'
import { OFF_AFTER_MS, TICK_MS } from '../constants.js'
import { joinCrew } from '../crew.js'
import { clampX, homeX, isHome } from '../layout.js'
import { hpOf, withHp } from '../hp.js'
import { bumpStat, STATS } from '../meters.js'
import { displayName } from '../names.js'
import { presentsOf } from '../present.js'
import { questsOf } from '../quests.js'
import { dueEvolution, HEAL_MS, nameOf, readyToEvolve, stoneEvolutionsReady } from '../records.js'
import { autoEvolves } from '../autopilot.js'
import { applyImageMode } from '../paint.js'
import { currentMode, modeOf } from '../modes.js'
import { MONS } from '../sprites.js'
import { S } from '../state.js'
import { dexOrderOf, dexRegionOf, dexShowOf } from '../pokedex.js'
import { loadChain } from './chaining.js'
import { restOf, trailOf } from './legends.js'
import { birdsOf, focusEnded } from './birds.js'
import { ballsUsedOf } from '../keyitems.js'
import { isFainted, isGone, isTuckedIn } from '../status.js'
import { assignedTo, canWork, crewVariant, endAgent, partyMons } from '../team.js'
import { logOnce } from './errors.js'
import { loadCustom } from './fetching.js'
import { savedEgg, savedWaiting } from './hatching.js'
import { birthdayOf, loadPartyPicks, settingsFrom, settingsMark } from './loading.js'
import { applyMode, modeBusy, readPlaySettings } from './modes.js'
import { applyDex, claimedAsRead, claimOnce, fileLostHere, freshen, keepBalls, lostFresh, pollStats, saveRecords, saveStats, statSaving, statWrites } from './saving.js'
import { leaveBand, showForMode, switchTo } from './switching.js'
import { gymsOf, leagueStateOf } from '../gyms.js'
import { caughtCountOf } from '../dex.js'
import { panesChanged, registerCommand, retitleTabs, tabsChanged, tabsShowing } from './panes.js'
import { errandsOf } from '../errands.js'
import { loadHidden, readTruck } from './errands.js'
import { storyOf } from '../story.js'
import { syncUnown } from './unown.js'
import { toast } from './toasts.js'
import { cutShortOf, finishRestore, restoredOf, restoringOf } from '../backups.js'
import { reloadingNow, reloadSave } from './trainer.js'
import { focusOf, focusOn } from '../focus.js'
import { loadTrip, syncRoutes, tellFastTravel } from './routing.js'
import { gymSwitched } from './gyms.js'
import { loadRed } from './red.js'
import { maybeTeamVisit } from './teamvisits.js'
import { maybeVisit } from './friending.js'
import { firstSteps, oakInTurn, oakNewsOf, todayOpenOf } from './guide.js'
import { caredOf } from './archiving.js'
import { withSeen } from './tips.js'
import { tellKeyItems } from './keynews.js'
import { oakExplains } from './lore.js'
import { bagOf } from '../items.js'
import { languageOf, t } from '../i18n.js'
import { loadRematches, loadTower } from './challenges.js'
import { syncCelebi } from './celebi.js'
import { syncOptionsSeen } from './newoptions.js'
import { faintedWords } from './health.js'
import { dayKey } from '../dates.js'
import { RANCH_PANE_ID } from './paneids.js'
import { BAG_KEY, BICYCLE_KEY, BIRDS_DUE_KEY, CARD_OPEN_KEY, DEX_KEY, DEX_LEGENDS_OPEN_KEY, DEX_ORDER_KEY, DEX_REGION_KEY, DEX_SHOW_KEY, DEX_TYPES_OPEN_KEY, ERRANDS_KEY, EVOLVED_KEY, FLASH_GIFT_KEY, FOCUS_KEY, FOCUS_OVER_TOLD_KEY, GATE_WAIT_KEY, GYMS_KEY, JOHTO_GYMS_KEY, JOHTO_LEAGUE_KEY, KANTO_MAP_KEY, LANGUAGE_KEY, LEAGUE_KEY, LEGEND_REST_KEY, LEGEND_TRAIL_KEY, LUCKY_KEY, MAP_LEGEND_OPEN_KEY, MASTER_BALL_KEY, MODE_KEY, MON_KEY, NUZLOCKE_KEY, OAK_NEWS_KEY, PRESENTS_KEY, QUESTS_KEY, RANCH_ON_BAND_KEY, RANCH_SEED_KEY, RESTED_KEY, RESTORED_AT_KEY, SEEN_AT_KEY, SESSIONS_KEY, SHOW_ALL_KEY, SOOTHE_KEY, STATS_KEY, STORY_KEY, STREAK_KEY, SYNC_KEY, TABS_FOLDED_KEY, TABS_OPEN_KEY, TIME_OFF_CLAIM_KEY, TIPS_SEEN_KEY, TOASTS_KEY, TODAY_OPEN_KEY } from '../storekeys.js'

// Saves both meters as they are now before the drain rate changes, so the slower
// rate only covers the time asleep. The buddies are tucked in and woken with the mon.
export async function setAsleep($, asleep) {
  const asked = [S.mon, ...S.buddies.filter(canShowBuddy).map((b) => b.name)]
  await freshen($, asked)
  const names = asked.filter((name) => name === S.mon || S.stats[name])
  for (const name of names) {
    for (const key of Object.keys(STATS)) bumpStat(key, 0, name)
    // HP as it is now, so the pace that changes covers only the time from here
    if (S.stats[name]?.hp) S.stats[name] = withHp(name, hpOf(name))
    S.stats[name] = { ...S.stats[name], asleep }
  }
  await saveStats($, names)
  $.ui.invalidate('ui.render')
}

// Each session takes what the others saved every SYNC_TICKS, two seconds
export const SYNC_TICKS = 40
// How often the party is checked against the live agents, and how old a ball must be
// before a missing agent pops it, so a fresh spawn the list hasn't caught up with stays
export const PARTY_SYNC_TICKS = 40
// An agent still at work, as the agent list reports it
const LIVE_STATUSES = ['pending', 'running', 'waiting']

// Pop the ball of any agent the engine no longer reports at work. A teammate in a pane of
// its own runs no loop here, so its turn never completes in this process, and this is the
// only way its ball ever pops.
export async function syncParty($) {
  const open = S.party.filter((ball) => ball.popStart === null && S.tick - ball.born >= PARTY_SYNC_TICKS)
  if (open.length === 0) return
  const live = new Set()
  for (const agent of await $.agent.list()) {
    if (!LIVE_STATUSES.includes(agent.status)) continue
    live.add(agent.id)
    if (agent.teammateId) live.add(agent.teammateId)
  }
  for (const ball of open) if (!live.has(ball.id)) endAgent(ball.id)
}

// Give a new subagent the mon assigned to its agent type, or when that one is busy or
// can't work, the next party mon nobody has, from the box as last saved
export async function joinCrewFor($, id, type) {
  const saved = await $.store.get(STATS_KEY)
  if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
  await loadPartyPicks($)
  const dex = await $.store.get(DEX_KEY)
  const assigned = assignedTo(type)
  const mons = assigned && canWork(assigned) ? [assigned, ...partyMons()] : partyMons()
  S.crew = joinCrew(S.crew, id, mons, (name) => crewVariant(name, dex))
  // The mon out for it is of the party, its ball kept for good
  const out = S.crew.find((m) => m.id === id)?.mon
  if (out) await keepBalls($, [out])
}

// Show the mon this one evolved into in another session, once nothing here is mid-move
function followEvolution($, into, record) {
  if (S.evolving || S.attack) return
  const name = nameOf(S.mon)
  const wasHome = isHome()
  delete S.stats[S.mon]
  S.stats[into] = record
  S.evolveDue = null
  // Drake's battle goes on with it under its new name
  S.partyRoster = S.partyRoster.map((mon) => (mon === S.mon ? into : mon))
  S.mon = into
  gymSwitched()
  if (wasHome) S.x = homeX()
  clampX()
  S.sentCells = null
  toast($, t('Congratulations! Your {name} evolved into {into}!', { name, into: displayName(into) }))
  $.ui.invalidate('ui.render')
}

// With sync on, show the mon last picked in another session. A pick that's this mon
// evolving elsewhere is left to followEvolution. Says whether it switched.
async function followPick($) {
  const pick = await $.store.get(MON_KEY)
  if (pick === S.seenPick || typeof pick !== 'string') return false
  if (!MONS.includes(pick)) await loadCustom($)
  const evolved = await $.store.get(EVOLVED_KEY)
  if (S.evolving || S.attack || evolved?.[S.mon] === pick) return false
  S.seenPick = pick
  if (pick === S.mon || !MONS.includes(pick)) return false
  // A mon gone from the box can't be shown, so this session keeps its own
  await freshen($, [pick])
  if (isGone(pick)) return false
  await switchTo($, pick, { save: false })
  gymSwitched()
  S.sentCells = null
  $.ui.invalidate('ui.render')
  return true
}

// Take the shown mon's record as another session showing it saved it: fed, petted, earned
// XP, or put to bed. Put to bed elsewhere while Claude works here, it wakes right back up
// in stepWake.
// The turns of bonuses left, and what else another session changes now and then, change seldom,
// so they're read every BONUS_SYNC_TICKS, not every sync
const BONUS_SYNC_TICKS = 10000 / TICK_MS
// The settings that change seldom are read every so many of those, on one the trainer's count
// and the minute's checks don't share, so their reads never land on one tick together
const SETTINGS_SYNCS = 3
// Alone, nothing but this session writes the store, so what those read changes only as this
// session saved it or as the day turned: they come every ALONE_SYNCS of their turns then, on a
// tick the beat, the tabs' refresh, and the trainer's count don't share
const ALONE_SYNCS = 3
const ALONE_SYNC_AT = 120
function syncsDue() {
  const every = BONUS_SYNC_TICKS * (alone() ? ALONE_SYNCS : 1)
  return { bonusDue: S.tick % every === (alone() ? ALONE_SYNC_AT : 0), settingsDue: S.tick % (every * SETTINGS_SYNCS) === (alone() ? ALONE_SYNC_AT : BONUS_SYNC_TICKS) }
}
// Whether the store holds a partner in the box, named as the mon on show
async function partnerChosen($) {
  const mon = await $.store.get(MON_KEY)
  const record = typeof mon === 'string' ? (await $.store.get(STATS_KEY))?.[mon] : null
  return Boolean(record && typeof record === 'object' && record.caught === true && !record.guest)
}
export async function syncSessions($) {
  // Due by the tick it starts at, as the reads below can take past the next one
  const { bonusDue, settingsDue } = syncsDue()
  // A backup another session restored is loaded here too, before anything here is saved over
  // it; an evolution, a hatch, or a present opening finishes first. One still being written back
  // is waited for, nothing read from it.
  const mark = await $.store.get(RESTORED_AT_KEY)
  // One left by a session closed partway is finished here, once nothing here is midway itself
  const cutShort = cutShortOf(mark, S.nowMs)
  if (cutShort && !S.evolving && !S.hatching && !S.opening && !reloadingNow()) {
    const finished = await finishRestore($, cutShort)
    if (finished === null) return
    await reloadSave($)
    toast($, t(finished ? 'A backup restore cut short was finished.' : "A backup restore cut short couldn't be finished, as its backup is gone, so the save stays as it was left."))
    return
  }
  if (restoringOf(mark, S.nowMs)) return
  // The store file lost, every key gone, is no restore: the mark goes back, and this session's
  // records with the next save
  if (await fileLostHere($, mark)) {
    await $.store.set(RESTORED_AT_KEY, S.restoredSeen)
    return
  }
  // One this session is loading already, as its own restore, isn't loaded twice
  const restored = restoredOf(mark)
  if (restored !== S.restoredSeen && !S.evolving && !S.hatching && !S.opening && !reloadingNow()) {
    await reloadSave($)
    toast($, t('The save was restored from a backup in another session.'))
    return
  }
  // A partner another session chose while this one still welcomed ends the welcome here too,
  // the save loaded as it chose: one in the box, not a guest on show, as Free mode's are, nor
  // the one a welcome a mode switch began here left behind
  if (S.choosing && (await partnerChosen($)) && S.choosing) {
    await reloadSave($)
    return
  }
  if (bonusDue) await syncBonuses($, settingsDue)
  // The Egg walks on with every session's work, so each shows its steps as last saved, unless
  // Cozy mode set it aside
  if (!S.hatching && !S.cozy) {
    const egg = await savedEgg($)
    S.egg = egg && S.eggSteps > 0 ? { ...egg, steps: Math.min(egg.total, egg.steps + S.eggSteps) } : egg
  }
  // What follows looks only for what another session did
  if (alone()) return
  if (S.syncOn && (await followPick($))) return
  const writes = statWrites
  const saved = await pollStats($)
  // What the shown mon evolved into matters only once its record is gone
  const evolved = saved?.[S.mon] ? null : await $.store.get(EVOLVED_KEY)
  const lost = saved && typeof saved === 'object' ? await lostFresh($, saved, Object.keys(S.stats)) : []
  // Nothing may await between this check and acting on what was read
  if (statSaving > 0 || writes !== statWrites) return
  // A mon met here moments ago that another session's save took out goes back in
  if (lost.length > 0) {
    await saveRecords($, lost)
    return
  }
  // Evolved in another session, the shown mon evolves here too. Released, it starts over.
  if (!saved?.[S.mon]) {
    const into = evolved?.[S.mon]
    if (MONS.includes(into) && saved?.[into]) {
      followEvolution($, into, saved[into])
      return
    }
    if (S.stats[S.mon] && saved && typeof saved === 'object') {
      delete S.stats[S.mon]
      S.evolveDue = null
      $.ui.invalidate('ui.render')
    }
    return
  }
  // Run away or lost in another session, it leaves this band too
  if (!isGone(S.mon) && (saved[S.mon].ranAway || saved[S.mon].dead)) {
    S.stats[S.mon] = saved[S.mon]
    await leaveBand($, { save: false })
    return
  }
  // A session that switched away from the shown mon parked it. It's still on show here, so
  // its record goes back unparked and drains on from where the park left it.
  const { parked, ...theirs } = saved[S.mon]
  if (parked && !isGone(S.mon)) {
    await freshen($, [S.mon])
    await saveRecords($, [S.mon])
  } else if (JSON.stringify(theirs) === JSON.stringify(S.stats[S.mon])) {
    return
  } else {
    const wasFainted = isFainted(S.mon)
    S.stats[S.mon] = theirs
    tabsChanged(tabsShowing(STATS_KEY))
    if (!wasFainted && isFainted(S.mon)) toast($, faintedWords(S.mon))
  }
  $.ui.invalidate('ui.render')
}

// The settings of how it looks and what it does for you, an auto, the size, the weather, as
// another session may have changed one, and what setting one here does done for it too
async function syncSettings($) {
  const before = settingsMark()
  const [images, autoEvolving, wandering] = [S.imageMode, autoEvolves(), S.wander]
  // All read first, then taken at once, unless a command or a press began meanwhile, which may be
  // writing one of them
  const began = S.settingWrites
  const read = await settingsFrom($)
  if (S.settingWrites !== began || S.commandsRunning > 0 || S.pressesRunning > 0) return
  Object.assign(S, read)
  // What a command does as it sets one, done here too: images drawn as set, an evolution owed by
  // its level waiting again with auto evolve turned off, and the spot it strolled to let go
  if (S.imageMode !== images) applyImageMode()
  if (autoEvolving && !autoEvolves() && !S.evolving) S.evolveDue = dueEvolution()
  if (!autoEvolving && autoEvolves() && !S.evolving) S.evolveDue = readyToEvolve()
  if (wandering && !S.wander) S.wanderTarget = null
  // Show-all, the birthday, and whether to ask for it, as another session set them, the settings
  // of play show-all opens read with it
  const showAll = (await $.store.get(SHOW_ALL_KEY)) === true
  const { birthday: shownBirthday, askBirthday } = await birthdayOf($)
  const others = JSON.stringify([showAll, shownBirthday, askBirthday]) !== JSON.stringify([S.showAll, S.birthday, S.askBirthday])
  if (others) {
    const showing = S.showAll !== showAll
    // The picker set to the birthday only as the birthday itself changed, a pick under way kept
    const moved = JSON.stringify(shownBirthday) !== JSON.stringify(S.birthday)
    Object.assign(S, { showAll, birthday: shownBirthday, askBirthday })
    if (shownBirthday && moved) S.birthdayDraft = [...shownBirthday]
    if (showing) await readPlaySettings($)
  }
  if (settingsMark() !== before || others) {
    panesChanged()
    $.ui.invalidate('ui.render')
  }
}

// The Today strip's, the Pokédex's, the map's legend's, the Card tab's and the long tabs' folds and picks, and
// the bicycle, as any session last left them, read with the settings, as seldom changed
async function syncFolds($) {
  S.todayOpen = todayOpenOf(await $.store.get(TODAY_OPEN_KEY))
  const typesOpen = (await $.store.get(DEX_TYPES_OPEN_KEY)) === true
  const legendOpen = (await $.store.get(MAP_LEGEND_OPEN_KEY)) === true
  const legendsOpen = (await $.store.get(DEX_LEGENDS_OPEN_KEY)) === true
  const show = dexShowOf(await $.store.get(DEX_SHOW_KEY))
  const order = dexOrderOf(await $.store.get(DEX_ORDER_KEY))
  const region = dexRegionOf(await $.store.get(DEX_REGION_KEY))
  if (typesOpen !== S.dexTypesOpen || legendOpen !== S.mapLegendOpen || legendsOpen !== S.dexLegendsOpen || show !== S.dexShow || order !== S.dexOrder || region !== S.dexRegion) panesChanged()
  if (show !== S.dexShow || order !== S.dexOrder || region !== S.dexRegion) S.dexFirst = null
  S.dexShow = show
  S.dexOrder = order
  S.dexRegion = region
  S.dexLegendsOpen = legendsOpen
  S.dexTypesOpen = typesOpen
  S.mapLegendOpen = legendOpen
  const cardChanged = await readOpen($, CARD_OPEN_KEY)
  const foldedChanged = await readOpen($, TABS_FOLDED_KEY)
  if ((await readOpen($, TABS_OPEN_KEY)) || cardChanged || foldedChanged) panesChanged()
  S.bikeOn = (await $.store.get(BICYCLE_KEY)) !== false
}

// What only a command or a moment of play changes, which sets it here as it saves it: as another
// session changed it, read with the settings
async function syncCommanded($) {
  const keys = [KANTO_MAP_KEY, TOASTS_KEY, LEGEND_TRAIL_KEY, LEGEND_REST_KEY, GATE_WAIT_KEY, FLASH_GIFT_KEY, BIRDS_DUE_KEY]
  const [map, toasts, trail, rest, gate, flash, birds] = await Promise.all(keys.map((key) => $.store.get(key)))
  Object.assign(S, {
    mapOn: map === true,
    toastsImportant: toasts === 'important',
    legendTrail: trailOf(trail),
    legendRest: restOf(rest),
    gateWait: gateWaitOf(gate),
    flashGift: flash === true,
    birdsDue: birdsOf(birds),
  })
}

async function syncBonuses($, settingsDue) {
  // A mode another session switched to, once nothing here is half done, its settings of play
  // read with it, or else as another session may have changed them
  // A command or a press here setting one, between its change and its write, isn't undone by a
  // read of the value it's writing over: they're read at the next sync
  const setting = S.commandsRunning > 0 || S.pressesRunning > 0
  if (!setting && modeOf(await $.store.get(MODE_KEY)) !== currentMode() && !modeBusy()) {
    await applyMode($)
    await showForMode($)
    $.ui.invalidate('ui.render')
  } else if (!setting) await readPlaySettings($)
  // The settings of how it looks and what it does for you, an auto, the size, the weather, less
  // often, as they change seldom: one changed in another session is this one's too
  if (settingsDue && !setting) await syncSettings($)
  if (settingsDue) await syncCommanded($)
  // Sync and Nuzlocke, which decide what a moment does, sooner
  const [sync, nuzlocke] = await Promise.all([$.store.get(SYNC_KEY), $.store.get(NUZLOCKE_KEY)])
  S.syncOn = sync === true
  S.nuzlockeOn = nuzlocke === true
  // The Ranch put on the band or taken off in another session: its tab's button and the band too
  const onBand = (await $.store.get(RANCH_ON_BAND_KEY)) === true
  if (onBand !== S.ranchOnBand) {
    S.ranchOnBand = onBand
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  // The Ranch as another session moved it on, at every sync while it shows, else less often
  if (settingsDue || S.openTabs.has(RANCH_PANE_ID) || S.ranchOnBand) {
    await readRanchProgress($)
    S.ranchSeed = seedOf(await $.store.get(RANCH_SEED_KEY)) ?? S.ranchSeed
  }
  // The dig's helper and the reader another session picked or turned to, so they're off the Ranch and the Lab here
  // The garden's, the incubator's, the couriers', the Pokémon Center's, the dojo's, the ice cream stand's, and Kurt's forge's too, with the mon on show in another session, which the dig
  // reads with it, and where the incubator stands, as its helpers work only while it has work
  if (ruinsOpen()) await Promise.all([readDig($), readRuinsWork($)]).catch((err) => logOnce($, err))
  else if (gardenOn() || incubatorHelpersOn() || couriersOn() || centerOn() || dojoOn() || iceOn() || forgeOn()) await readShownLast($).catch((err) => logOnce($, err))
  if (couriersOn()) await readCourierWork($).catch((err) => logOnce($, err))
  if (centerOn()) await readCenterWork($).catch((err) => logOnce($, err))
  if (dojoOn()) await readDojoWork($).catch((err) => logOnce($, err))
  if (iceOn()) await readIceWork($).catch((err) => logOnce($, err))
  if (forgeOn()) await readForgeWork($).catch((err) => logOnce($, err))
  if (gardenOn()) await readGardenWork($).catch((err) => logOnce($, err))
  if (incubatorHelpersOn()) await Promise.all([readIncubatorWork($), savedIncubator($)]).catch((err) => logOnce($, err))
  if (settingsDue) await syncFolds($)
  await loadChain($)
  // A trip another session began or ended, and the places it worked a day at
  await loadTrip($)
  // Celebi's story another session moved on, as a day in the past it began or ended
  await syncCelebi($)
  // The rematches won today and the Battle Tower's run, as another session left them
  await loadRematches($)
  await loadTower($)
  // The new options another session saw
  if (await syncOptionsSeen($)) {
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  // The Eggs waiting in line, as another session gave or started one
  const waiting = S.cozy ? 0 : (await savedWaiting($)).length
  if (waiting !== S.eggsWaiting) {
    S.eggsWaiting = waiting
    $.ui.invalidate('ui.render')
  }
  // Professor Oak's news told or done with in another session, read in turn with this one's
  await oakInTurn(async () => {
    const oak = oakNewsOf(await $.store.get(OAK_NEWS_KEY))
    if (JSON.stringify(oak) === JSON.stringify(S.oakNews)) return
    S.oakNews = oak
    $.ui.invalidate('ui.render')
  })
  // The language another session picked, every tab drawn again in it
  const language = settingsDue ? languageOf(await $.store.get(LANGUAGE_KEY)) : S.language
  if (language !== S.language) {
    S.language = language
    await retitleTabs($)
    await registerCommand($)
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  // Focus as another session set it, its end told once, as this sync finds it ended since the last
  const focus = focusOf(await $.store.get(FOCUS_KEY))
  if (focus.until !== S.focusUntil) {
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  S.focusUntil = focus.until
  S.focusMinutes = focus.minutes
  if (S.focusWas && !focusOn() && focus.until > 0) {
    // Told by one session alone, as every open one finds it over
    if (await claimOnce($, FOCUS_OVER_TOLD_KEY, (saved) => saved?.value === focus.until, focus.until)) toast($, '🎧 ' + t('Focus is over: wild mons come again.'))
    await focusEnded($, focus)
  }
  S.focusWas = focusOn()
  // The story moved on in another session, in the Bag here too
  const story = storyOf(await $.store.get(STORY_KEY))
  if (JSON.stringify(story) !== JSON.stringify(S.story)) {
    S.story = story
    panesChanged()
  }
  // An Unown letter caught or shown in another session, in the Report here too
  await syncUnown($)
  // An errand moved on in another session, in the Bag here too
  const errands = errandsOf(await $.store.get(ERRANDS_KEY))
  if (JSON.stringify(errands) !== JSON.stringify(S.errands)) {
    S.errands = errands
    panesChanged()
  }
  // Someone sent off till tomorrow in another session, gone here too
  await loadHidden($)
  // The truck only while it may stand, in another session too: not in Cozy, nor before Lt.
  // Surge's badge, nor once Mew is found
  if (!S.cozy && S.gyms.surge && S.truck.found === null) await readTruck($)
  // A Master Ball spent, or a best streak reached, in another session changes the Bag here
  const keys = S.masterBallsUsed + ' ' + S.streakBest
  // One thrown here and still shaking is spent, though the store hears of it only once it holds
  const spent = ballsUsedOf(await $.store.get(MASTER_BALL_KEY))
  S.masterBallsUsed = S.wild?.masterBall ? Math.max(S.masterBallsUsed, spent) : spent
  S.streak = await $.store.get(STREAK_KEY)
  S.streakBest = Math.max(S.streakBest, Number(S.streak?.best) || 0)
  if (keys !== S.masterBallsUsed + ' ' + S.streakBest) panesChanged()
  // Badges, the Hall of Fame, and the species caught, as the key items and the ghosts read
  // them, Johto's too; each only grows, so one this session has and hasn't saved yet stays
  S.gyms = { ...S.gyms, ...gymsOf(await $.store.get(GYMS_KEY)) }
  S.johtoGyms = { ...S.johtoGyms, ...gymsOf(await $.store.get(JOHTO_GYMS_KEY), 'johto') }
  const fame = leagueStateOf(await $.store.get(LEAGUE_KEY)).fame
  if (fame.length > S.league.fame.length) S.league = { ...S.league, fame }
  const johtoFame = leagueStateOf(await $.store.get(JOHTO_LEAGUE_KEY)).fame
  if (johtoFame.length > S.johtoLeague.fame.length) S.johtoLeague = { ...S.johtoLeague, fame: johtoFame }
  // Red beaten today in another session waits no more here
  await loadRed($)
  // A species another session caught may open the Ranch, or bring its count closer on the Box's button
  const dex = await $.store.get(DEX_KEY)
  const caught = Math.max(S.caughtCount, caughtCountOf(dex))
  if (caught !== S.caughtCount) panesChanged()
  applyDex(dex, caught)
  // A pet, a feed, or a tab looked into in another session ticks a new trainer's first steps
  // here, read only while some wait
  if (firstSteps()) {
    const cared = await caredOf($)
    S.cared = { pet: S.cared.pet || cared.pet, feed: S.cared.feed || cared.feed }
    S.tipsSeen = withSeen(await $.store.get(TIPS_SEEN_KEY))
  }
  // Fast Travel opened, and key items earned, once the story, the errands, and the badges are
  // as saved
  await tellFastTravel($)
  await tellKeyItems($)
  // A stone's or a trade's evolution ready, its ✨ Evolve button showing, has Oak tell the ways
  // a mon evolves
  if (stoneEvolutionsReady(bagOf(await $.store.get(BAG_KEY))).length > 0) await oakExplains($, 'evolveWays')
  const [rested, lucky, soothe, quests] = await Promise.all([RESTED_KEY, LUCKY_KEY, SOOTHE_KEY, QUESTS_KEY].map((key) => $.store.get(key)))
  S.restedTurns = Number(rested) || 0
  S.luckyTurns = Number(lucky) || 0
  S.sootheTurns = Number(soothe) || 0
  S.quests = questsOf(quests, dayKey(S.nowMs))
  // Today's place another session moved to, its region, and setting off for Johto, its scenery
  // and map here too
  await syncRoutes($)
  // Read first, so a present that started opening meanwhile keeps the list it opened from
  const presents = presentsOf(await $.store.get(PRESENTS_KEY))
  if (!S.opening && !S.opened && !S.cozy) S.presents = presents
}

// A tucked-in mon wakes when Claude starts working, or when it has a berry to eat,
// a move to play, or an evolution to go through
export function stepWake($) {
  if (isTuckedIn() && (S.turnRunning || S.food || S.attack || S.evolving || S.evolveDue)) setAsleep($, false).catch((err) => logOnce($, err))
}

// Ticks stop while the machine sleeps, so the meters resync with the real clock
// The meters drain at OFF_DRAIN of their speed while no session runs: Claude Code closed,
// or the laptop off or asleep. Every open session marks the store as seen every BEAT_MS.
// A session that starts long after the last mark, or a running one whose own beat comes
// late because the laptop slept, moves every meter's timestamp on by the rest of that
// time, so only OFF_DRAIN of it counts. This stacks with /pokemon sleep's slower drain.
const OFF_DRAIN = 0.25
const BEAT_MS = 10 * 1000
export const BEAT_TICKS = BEAT_MS / TICK_MS

async function slowMeters($, now, offMs) {
  await freshen($, Object.keys(S.stats))
  // A stamp set during the gap, by another session, only sees the gap after it
  const overlap = (at) => Math.min(offMs, Math.max(0, now - at))
  const draining = Object.keys(S.stats).filter((name) => !S.stats[name].parked)
  for (const name of draining) {
    const record = { ...S.stats[name] }
    for (const key of Object.keys(STATS)) {
      if (record[key]?.at !== undefined) record[key] = { ...record[key], at: record[key].at + overlap(record[key].at) * (1 - OFF_DRAIN) }
    }
    S.stats[name] = record
  }
  // A heal takes open time too, so its end moves on by all of the gap it ran through
  const healing = Object.keys(S.stats).filter((name) => typeof S.stats[name].healing?.until === 'number')
  for (const name of healing) {
    const { from, until } = S.stats[name].healing
    const start = from ?? until - HEAL_MS
    const shift = overlap(start)
    S.stats[name] = { ...S.stats[name], healing: { from: start + shift, until: until + shift } }
  }
  await saveRecords($, [...new Set([...draining, ...healing])])
}

// The gap runs from the last mark any session left, so time another session was open
// never counts as off, whether this one is starting or its own ticks came late
// Each beat reads the mark, and writes it only once it's SEEN_WRITE_MS old, so the open
// sessions together rewrite the store for it about that often, not every beat each
const SEEN_WRITE_MS = 30 * 1000
// One beat at a time, the tick's and a turn's catching up as the computer wakes, and the mark
// written before the time off is counted, so neither a second beat here nor another session's
// counts the same time off again. A mark ahead of the clock, as one set back leaves, is no mark.
// One stuck past a minute is let go, so the commands and presses waiting on a beat never hang
let beating = null
let beatingAt = 0
const BEAT_STUCK_TICKS = 60000 / TICK_MS
export function beat($) {
  if (beating && S.tick - beatingAt > BEAT_STUCK_TICKS) beating = null
  if (!beating) {
    beatingAt = S.tick
    const run = beatNow($).finally(() => {
      if (beating === run) beating = null
    })
    beating = run
  }
  return beating
}
async function beatNow($) {
  const saved = await $.store.get(SEEN_AT_KEY)
  const now = await $.clock.now()
  const since = typeof saved === 'number' && saved <= now ? saved : null
  const lastBeat = S.beatAt
  S.nowMs = now
  S.beatAt = now
  // Of the sessions waking together, the one whose claim held with the mark still as it read it
  // counts the time off, the others finding it moved on
  const off = since !== null && now - since > OFF_AFTER_MS && (await claimedAsRead($, TIME_OFF_CLAIM_KEY, SEEN_AT_KEY, saved))
  if (since === null || now - since >= SEEN_WRITE_MS) await $.store.set(SEEN_AT_KEY, now)
  // The time off not counted, as a failure leaves it, is left for the next beat: the mark goes back
  // A failure that wrote none of it, the box as it was, puts the mark back; one that wrote it
  // keeps the mark, so no beat counts it again
  if (off) {
    const box = () => $.store.get(STATS_KEY).then(JSON.stringify, () => null)
    const before = await box()
    await slowMeters($, now, now - since - BEAT_MS).catch(async (err) => {
      if ((await $.store.get(SEEN_AT_KEY)) === now && (await box()) === before) await $.store.set(SEEN_AT_KEY, since)
      throw err
    })
  }
  await markSession($, now, lastBeat)
  await maybeVisit($)
  maybeTeamVisit()
}

// A gap since the last beat long enough to count as time off, as the computer waking leaves,
// has the beat run first, so a turn, a pet, or a feed in the seconds after saves the meters with
// the time off's lighter drain, not the whole night's
export async function catchUpBeat($) {
  if (S.beatAt !== null && (await $.clock.now()) - S.beatAt > OFF_AFTER_MS) await beat($)
}

// Every open session keeps a mark under sessions, { at, place, mon }, rewritten once SEEN_WRITE_MS
// old, as soon as another session's write left it out, or as its mon on show changes, a mark SESSION_GONE_MS old counting
// for none; the pane tells the open ones' places, this session's project folders
export const SESSION_GONE_MS = 90 * 1000

// The session's own id, the same across /reload-plugins, so a reload leaves no second mark, and
// no claim of its own is taken for another session's
export async function markId($) {
  if (!S.markId) {
    try {
      S.markId = (await $.session.id()) || S.sessionToken
    } catch {
      S.markId = S.sessionToken
    }
  }
  return S.markId
}

// A beat after a gap past SESSION_GONE_MS, as the computer waking leaves, counts the marks open as
// they were at the beat before, so the sessions waking with this one, their marks as old as the
// sleep, aren't taken for gone till they've had a beat of their own to mark themselves again. A
// mark ahead of the clock, as a clock set wrong once leaves of a session gone since, is no session.
async function markSession($, now, lastBeat = null) {
  const saved = await $.store.get(SESSIONS_KEY)
  const marks = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const from = lastBeat !== null && lastBeat < now && now - lastBeat > SESSION_GONE_MS ? lastBeat : now
  const open = Object.fromEntries(Object.entries(marks).filter(([, m]) => typeof m?.at === 'number' && from - m.at < SESSION_GONE_MS && m.at - now < SESSION_GONE_MS && typeof m.place === 'string'))
  const id = await markId($)
  const mine = open[id]
  // Each with its mon on show, written again as it changes, so the dojo here trains none of theirs
  if (!mine || now - mine.at >= SEEN_WRITE_MS || mine.mon !== S.mon) {
    open[id] = { at: now, place: placeOf(S.cwd), mon: S.mon }
    await $.store.set(SESSIONS_KEY, open)
  }
  S.shownElsewhere = Object.entries(open).flatMap(([key, mark]) => (key !== id && typeof mark.mon === 'string' ? [mark.mon] : []))
  const places = Object.values(open).map((m) => m.place).sort()
  if (places.join() !== S.sessionsOpen.join()) {
    S.sessionsOpen = places
    $.ui.invalidate('ui.render')
  }
}
// No other session open, as the marks tell, so nothing but this one writes the store
export const alone = () => S.sessionsOpen.length <= 1
// This the only session open, as the marks read once at least tell; none read yet tells nothing
export const soleSession = () => S.sessionsOpen.length === 1
const placeOf = (cwd) => (typeof cwd === 'string' ? cwd.replaceAll('\\', '/').replace(/\/$/, '').split('/').pop() || cwd : 'a session')

// A session ending takes its mark away, so the others count it gone at once
export async function unmarkSession($) {
  const saved = await $.store.get(SESSIONS_KEY)
  const id = await markId($)
  if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !(id in saved)) return
  const { [id]: _, ...rest } = saved
  await $.store.set(SESSIONS_KEY, rest)
}

export async function resyncMeters($) {
  S.nowMs = await $.clock.now()
  S.tabsDirty.add('main')
}
