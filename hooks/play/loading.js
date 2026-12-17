// Loading a session: the save read in, the mon shown as the session settles, the party's
// picks, and the theme's ink.

import { gateWaitOf } from '../gatewait.js'
import { caredOf } from './archiving.js'
import { hintLegendAhead } from './legendnews.js'
import { restOf, trailHere } from './legends.js'
import { birdsOf } from './birds.js'
import { readOpen } from './folds.js'
import { forgetWaiting } from './journaling.js'
import { INKS } from '../art.js'
import { AUTOS, autoKey, cozyAutosOf } from '../autopilot.js'
import { inkFor } from '../band.js'
import { unpark } from '../meters.js'
import { IMAGE_MODES } from '../paint.js'
import { listJohto, MONS, VARIANTS } from '../sprites.js'
import { goldSilver } from '../johto.js'
import { S } from '../state.js'
import { heldApricorns } from '../apricorns.js'
import { ballsUsedOf } from '../keyitems.js'
import { boxEmpty, isGone } from '../status.js'
import { MON_SIZES, SIZES } from '../zoom.js'
import { MOTIONS } from './blitting.js'
import { logOnce } from './errors.js'
import { loadCustom } from './fetching.js'
import { loadTrainerName, welcomeAfresh } from './onboarding.js'
import { oakNewsLoaded, todayOpenOf } from './guide.js'
import { applyMode } from './modes.js'
import { loadTrainer, tellBagMoved, tellChallenges, tellLab, tellLabWork, tellPhone } from './trainerlevel.js'
import { claimOpening } from './presents.js'
import { loadGyms } from './gyms.js'
import { loadLeague, loadRoster } from './league.js'
import { loadCelebi } from './celebi.js'
import { loadUnown } from './unown.js'
import { readAlph } from './alph.js'
import { loadRematches, loadTower } from './challenges.js'
import { setProbe } from './probe.js'
import { loadRoute } from './routing.js'
import { partyList } from '../team.js'
import { applyDex, keepBalls, markMissedEvolutions, saveStats } from './saving.js'
import { keepVariantEarned, leaveBand, showForMode } from './switching.js'
import { errandsOf } from '../errands.js'
import { loadHidden, readTruck } from './errands.js'
import { storyOf } from '../story.js'
import { focusOf } from '../focus.js'
import { tellKeyItems } from './keynews.js'
import { isVersion } from '../news.js'
import { loadLook } from './looking.js'
import { claimHatch, hatchStale } from './hatching.js'
import { dueEvolution } from '../records.js'
import { backupsLoaded, restoredOf } from '../backups.js'
import { languageOf, systemLanguage } from '../i18n.js'
import { loadOptionsSeen } from './newoptions.js'
import { PHONE_OPTION, phoneOpen } from './calling.js'
import { LAB_OPTION, labOpen, tabOptions } from './buttons.js'
import { readButtons } from '../buttonplaces.js'
import { dexOrderOf, dexRegionOf, dexShowOf } from '../pokedex.js'
import { researchFrom } from '../research.js'
import { countResearched } from './researching.js'
import { loadChain } from './chaining.js'
import { FOLDED_AT_START, settingOptions } from './settings.js'
import { takeRuns } from './callruns.js'
import { readRanchProgress } from './ranch.js'
import { readDig } from './ruinsdig.js'
import { readersOn, readRuinsWork } from './ruinswork.js'
import { centerOn, readCenterWork } from './centerwork.js'
import { dojoOn, readDojoWork } from './dojowork.js'
import { iceOn, readIceWork } from './icework.js'
import { forgeOn, readForgeWork } from './forgework.js'
import { couriersOn, readCourierWork } from './courierwork.js'
import { savedIncubator } from './labwork.js'
import { gardenOn, readGardenWork } from './gardenwork.js'
import { incubatorHelpersOn, readIncubatorWork } from './incubatorwork.js'
import { seedOf } from '../ranchlayout.js'
import { AGENT_TYPES_KEY, APRICORNS_KEY, ASK_BIRTHDAY_KEY, AUTO_EVOLVE_KEY, AUTO_GARDEN_KEY, BICYCLE_KEY, BIRDS_DUE_KEY, BIRTHDAY_KEY, BUDDY_BONDS_KEY, BUGS_KEY, CAPSULE_TOPICS_KEY, CARD_OPEN_KEY, COZY_AUTOS_KEY, DEBUG_KEY, DEX_KEY, DEX_LEGENDS_OPEN_KEY, DEX_ORDER_KEY, DEX_REGION_KEY, DEX_SHOW_KEY, DEX_TYPES_OPEN_KEY, EMOJI_KEY, ERRANDS_KEY, EVENTS_KEY, FLASH_GIFT_KEY, FOCUS_KEY, GATE_WAIT_KEY, GUIDED_KEY, IMAGES_KEY, KANTO_MAP_KEY, LANGUAGE_KEY, LEGEND_REST_KEY, LUCKY_KEY, MAP_LEGEND_OPEN_KEY, MASTER_BALL_KEY, MON_KEY, MON_SIZE_KEY, MOTION_KEY, NEWS_BEFORE_KEY, NUZLOCKE_KEY, OAK_NEWS_KEY, PANE_BUTTONS_KEY, PANE_KEY, PANE_WIDTH_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY, RANCH_ON_BAND_KEY, RANCH_SEED_KEY, RESEARCH_KEY, RESTED_KEY, RESTORED_AT_KEY, SETTINGS_FOLDED_KEY, SIZE_KEY, SOOTHE_KEY, SPECIMEN_ASK_KEY, SPECIMEN_KEY, STATS_KEY, STONE_BUTTON_KEY, STORY_KEY, STREAK_KEY, SYNC_KEY, TABS_FOLDED_KEY, TABS_OPEN_KEY, TIPS_SEEN_KEY, TOASTS_KEY, TODAY_OPEN_KEY, TUTORIAL_KEY, UPDATE_NOTES_KEY, VARIANT_KEY, WANDER_KEY, WEATHER_KEY, YEAR_SHOWN_KEY } from '../storekeys.js'

export async function loadPartyPicks($) {
  const saved = await $.store.get(PARTY_PICKS_KEY)
  S.partyPicks = Array.isArray(saved) ? saved.filter((name) => MONS.includes(name)) : null
  const types = await $.store.get(AGENT_TYPES_KEY)
  S.agentTypes = Array.isArray(types) ? types.filter((type) => typeof type === 'string') : []
  const agents = await $.store.get(PARTY_AGENTS_KEY)
  S.partyAgents = {}
  if (agents && typeof agents === 'object') {
    for (const [type, name] of Object.entries(agents)) if (MONS.includes(name)) S.partyAgents[type] = name
  }
}

export async function themeInk($) {
  try {
    const rows = await $.config.list()
    return inkFor(rows.find((row) => row.key === 'theme')?.value)
  } catch {
    return INKS.dark
  }
}

// The settings of how the mod looks and what it does for you, read as a session starts and
// again now and then, as another session may have changed one
export async function readSettings($) {
  Object.assign(S, await settingsFrom($))
}
// The settings as saved, read whole before any is taken: a size, an image mode, or a motion not
// known keeps the one in use
export async function settingsFrom($) {
  const get = (key) => $.store.get(key)
  const savedSize = await get(SIZE_KEY)
  const savedMonSize = await get(MON_SIZE_KEY)
  const savedImages = await get(IMAGES_KEY)
  const savedMotion = await get(MOTION_KEY)
  const autos = { ...S.autos }
  for (const name of AUTOS) {
    const saved = await get(autoKey(name))
    autos[name] = typeof saved === 'boolean' ? saved : null
  }
  return {
    wander: (await get(WANDER_KEY)) !== false,
    emojiOn: (await get(EMOJI_KEY)) === true,
    size: Object.hasOwn(SIZES, savedSize) ? savedSize : S.size,
    monSize: Object.hasOwn(MON_SIZES, savedMonSize) ? savedMonSize : 'medium',
    imageMode: Object.hasOwn(IMAGE_MODES, savedImages) ? savedImages : S.imageMode,
    motion: Object.hasOwn(MOTIONS, savedMotion) ? savedMotion : S.motion,
    // Off unless turned on, so an evolution waits to be seen and chosen, a milestone kept in view
    autoEvolve: (await get(AUTO_EVOLVE_KEY)) === true,
    stoneButton: (await get(STONE_BUTTON_KEY)) !== false,
    autoGarden: (await get(AUTO_GARDEN_KEY)) !== false,
    autos,
    cozyAutos: cozyAutosOf(await get(COZY_AUTOS_KEY)),
    bugsOn: (await get(BUGS_KEY)) !== false,
    weatherOn: (await get(WEATHER_KEY)) !== false,
    updateNotes: (await get(UPDATE_NOTES_KEY)) !== false,
    eventsOn: (await get(EVENTS_KEY)) !== false,
    // Off unless turned on, so Professor Oak takes the mon he asks for by himself
    specimenAsk: (await get(SPECIMEN_ASK_KEY)) === true,
    capsuleOn: (await get(CAPSULE_TOPICS_KEY)) !== false,
  }
}
// The birthday as saved, sound or none, and whether it's still to be asked
export async function birthdayOf($) {
  const saved = await $.store.get(BIRTHDAY_KEY)
  const birthday = Array.isArray(saved) && saved.length === 2 ? saved : null
  return { birthday, askBirthday: (await $.store.get(ASK_BIRTHDAY_KEY)) === true && !birthday }
}
// What those settings come to, to tell a change by
export const settingsMark = () => JSON.stringify([S.wander, S.emojiOn, S.size, S.monSize, S.imageMode, S.motion, S.autoEvolve, S.stoneButton, S.autoGarden, S.autos, S.cozyAutos, S.bugsOn, S.weatherOn, S.updateNotes, S.eventsOn, S.specimenAsk, S.capsuleOn])

// Take the save from the store: as a session starts, and once a backup is restored
export async function loadSave($) {
  // The clock as the save loads, for what it reads by the day: an outfit of the year's days
  S.nowMs = await $.clock.now()
  // The last restore, any session's, as this save has it, so a newer one is loaded as it comes
  S.restoredSeen = restoredOf(await $.store.get(RESTORED_AT_KEY))
  // Kurt's balls as this save holds them, a throw before a restore never spent from it
  S.kurtThrown = []
  S.apricorns = heldApricorns(await $.store.get(APRICORNS_KEY))
  backupsLoaded()
  S.cozyRanchTold = false
  // The words on the Ruins' walls read again from this save
  S.alphWords = null
  // Counts gathered for the save before this one, if any, are not this one's; nor the garden's
  // water and picks counted for it, its berries gone with its bag
  forgetWaiting()
  S.gardenWater = 0
  S.orchardWater = 0
  S.gardenWorkDue = 0
  S.gardenPicksHeld = []
  await loadCustom($).catch((err) => logOnce($, err))
  // Johto's mons the box holds listed before the partner, the party, and the buddies are read
  // from them, and the rest once the journey and the mode are read, if Johto is open
  const box = await $.store.get(STATS_KEY)
  listJohto(Object.keys(box && typeof box === 'object' ? box : {}))
  const savedMon = await $.store.get(MON_KEY)
  if (MONS.includes(savedMon)) S.mon = savedMon
  S.seenPick = savedMon ?? null
  S.syncOn = (await $.store.get(SYNC_KEY)) === true
  S.nuzlockeOn = (await $.store.get(NUZLOCKE_KEY)) === true
  await loadPartyPicks($)
  const savedVariant = await $.store.get(VARIANT_KEY)
  if (VARIANTS.includes(savedVariant)) S.variant = savedVariant
  await readSettings($)
  const bonds = await $.store.get(BUDDY_BONDS_KEY)
  S.pairBonds = bonds && typeof bonds === 'object' ? bonds : {}
  S.mapOn = (await $.store.get(KANTO_MAP_KEY)) === true
  S.bikeOn = (await $.store.get(BICYCLE_KEY)) !== false
  S.errands = errandsOf(await $.store.get(ERRANDS_KEY))
  await loadHidden($)
  await readTruck($)
  S.story = storyOf(await $.store.get(STORY_KEY))
  S.toastsImportant = (await $.store.get(TOASTS_KEY)) === 'important'
  const savedLanguage = await $.store.get(LANGUAGE_KEY)
  S.language = languageOf(savedLanguage)
  const focus = focusOf(await $.store.get(FOCUS_KEY))
  S.focusUntil = focus.until
  // The call runs of the session that ended a turn last, taken up once a session
  await takeRuns($)
  S.focusMinutes = focus.minutes
  // The kinds caught as this save has them, none kept from before it
  S.caughtKinds = []
  applyDex(await $.store.get(DEX_KEY))
  S.streak = await $.store.get(STREAK_KEY)
  const away = await $.store.get(SPECIMEN_KEY)
  S.labAway = typeof away?.name === 'string' && Number.isFinite(away.until) ? away.name : null
  S.labAsking = typeof away?.name === 'string' && !Number.isFinite(away.until) ? away.name : null
  S.streakBest = Number(S.streak?.best) || 0
  S.masterBallsUsed = ballsUsedOf(await $.store.get(MASTER_BALL_KEY))
  await loadGyms($)
  await loadLeague($)
  await loadRematches($)
  await loadTower($)
  await loadRoute($)
  await loadRoster($)
  await loadCelebi($)
  await loadUnown($)
  await readAlph($)
  setProbe((await $.store.get(DEBUG_KEY)) === true, await $.clock.now())
  Object.assign(S, await birthdayOf($))
  S.cared = await caredOf($)
  // The picker starts at the birthday saved
  if (S.birthday) S.birthdayDraft = [...S.birthday]
  // The pane is on unless /pokemon pane or closing it by hand put the mon back in the band
  S.paneOn = (await $.store.get(PANE_KEY)) !== false
  // Unfolded unless folded, so a new trainer sees the tabs' buttons without looking for the ⋯
  S.paneButtonsOpen = (await $.store.get(PANE_BUTTONS_KEY)) !== false
  S.todayOpen = todayOpenOf(await $.store.get(TODAY_OPEN_KEY))
  S.ranchOnBand = (await $.store.get(RANCH_ON_BAND_KEY)) === true
  // The ranch's layout as any session picked it, as the terrain's places hang on it
  S.ranchSeed = seedOf(await $.store.get(RANCH_SEED_KEY))
  // The year last reviewed, as a review tab the desktop opens again with the session shows it
  const reviewed = Number(await $.store.get(YEAR_SHOWN_KEY))
  if (reviewed >= new Date(S.nowMs).getFullYear() - 1) S.reviewYear = reviewed
  // Read from scratch, so a backup brought back without the Ranch's progress starts it over rather
  // than this session's points, kept for a lost file alone, going back in
  Object.assign(S, { ranchPoints: 0, ranchKinds: [], ranchPals: {} })
  await readRanchProgress($)
  S.dexTypesOpen = (await $.store.get(DEX_TYPES_OPEN_KEY)) === true
  S.dexLegendsOpen = (await $.store.get(DEX_LEGENDS_OPEN_KEY)) === true
  S.dexShow = dexShowOf(await $.store.get(DEX_SHOW_KEY))
  S.dexOrder = dexOrderOf(await $.store.get(DEX_ORDER_KEY))
  S.dexRegion = dexRegionOf(await $.store.get(DEX_REGION_KEY))
  await loadChain($)
  S.mapLegendOpen = (await $.store.get(MAP_LEGEND_OPEN_KEY)) === true
  await readOpen($, CARD_OPEN_KEY)
  await readOpen($, TABS_OPEN_KEY)
  await readOpen($, TABS_FOLDED_KEY)
  S.openTabs = new Set((await $.ui.panes().catch(() => [])).map((pane) => pane.id))
  const folded = await $.store.get(SETTINGS_FOLDED_KEY)
  // A new player's Settings, a save with no mon yet, start with every section folded away, kept so
  // for every session after
  S.settingsFolded = Array.isArray(folded) ? folded.filter((title) => typeof title === 'string') : savedMon == null ? [...FOLDED_AT_START] : []
  // A write gone wrong never holds the load up: the folds stay for this session all the same
  if (!Array.isArray(folded) && savedMon == null) await $.store.set(SETTINGS_FOLDED_KEY, S.settingsFolded).catch((err) => logOnce($, err))
  // The kinds researched as saved, for the Oval Charm from the start
  countResearched(researchFrom(await $.store.get(RESEARCH_KEY)))
  const savedWidth = await $.store.get(PANE_WIDTH_KEY)
  S.paneWidth = Number.isInteger(savedWidth) && savedWidth > 0 ? savedWidth : null
  const savedStats = await $.store.get(STATS_KEY)
  // None saved, as in a restored backup without any, is an empty box, not the one in memory
  S.stats = savedStats && typeof savedStats === 'object' ? savedStats : {}
  await markMissedEvolutions($, await $.clock.now())
  // The trainer's level, which opens features as it grows, then the mode, and what Cozy sets
  // aside: fights, quests, the Egg, and presents
  const levelWasSaved = await loadTrainer($)
  const mode = await applyMode($)
  if (goldSilver()) listJohto()
  await tellBagMoved($, levelWasSaved).catch((err) => logOnce($, err))
  await tellChallenges($, levelWasSaved).catch((err) => logOnce($, err))
  await tellPhone($, levelWasSaved).catch((err) => logOnce($, err))
  await tellLab($, levelWasSaved).catch((err) => logOnce($, err))
  await tellLabWork($, levelWasSaved).catch((err) => logOnce($, err))
  const buttons = await readButtons($)
  S.buttonPlaces = buttons.places
  S.buttonOrder = buttons.order
  S.restedTurns = Number(await $.store.get(RESTED_KEY)) || 0
  S.luckyTurns = Number(await $.store.get(LUCKY_KEY)) || 0
  S.sootheTurns = Number(await $.store.get(SOOTHE_KEY)) || 0
  // An Egg left hatching when its session closed hatches here, claimed so no other session
  // hatches it too, unless a session hatching it now has it, and so does a present left opening
  const hatching = S.egg?.hatching && hatchStale(S.egg) ? await claimHatch($, S.egg) : null
  if (hatching) S.egg = hatching
  S.hatching = hatching ? { start: S.tick } : null
  S.opening = S.presents[0]?.opening && (await claimOpening($, { leftOpening: true })) ? { start: S.tick } : null
  // Trainer and Cozy mode start a save with no mon yet by choosing a partner
  S.choosing = mode !== 'free' && savedMon == null && boxEmpty()
  S.partnerAgain = false
  // A new save speaks the system's language from its welcome on, kept so every session agrees
  if (savedLanguage == null && savedMon == null && Object.keys(S.stats).length === 0) {
    S.language = systemLanguage()
    await $.store.set(LANGUAGE_KEY, S.language)
  }
  // A save loaded starts with no walk and no secret starter found, as a welcome begun again does
  S.trainerWalk = null
  S.trainerCalls = []
  S.walksHad = null
  welcomeAfresh()
  await loadTrainerName($)
  S.tutorial = (await $.store.get(TUTORIAL_KEY)) === true
  S.oakNews = oakNewsLoaded(await $.store.get(OAK_NEWS_KEY))
  S.guided = (await $.store.get(GUIDED_KEY)) === true
  const before = await $.store.get(NEWS_BEFORE_KEY)
  S.newsBefore = isVersion(before) ? before : null
  const seen = await $.store.get(TIPS_SEEN_KEY)
  S.tipsSeen = Array.isArray(seen) ? seen : []
  // Key items earned with no session to tell them, told; a save meeting this for the first
  // time holds all its own told already
  await tellKeyItems($).catch((err) => logOnce($, err))
  // The legend's place the journey is at known, and Professor Oak's word of one it reaches
  // tomorrow, as a session starts late
  S.legendRest = restOf(await $.store.get(LEGEND_REST_KEY))
  S.gateWait = gateWaitOf(await $.store.get(GATE_WAIT_KEY))
  S.flashGift = (await $.store.get(FLASH_GIFT_KEY)) === true
  S.birdsDue = birdsOf(await $.store.get(BIRDS_DUE_KEY))
  await trailHere($).catch((err) => logOnce($, err))
  await hintLegendAhead($, (await $.store.get(DEX_KEY)) ?? {}).catch((err) => logOnce($, err))
  await loadLook($).catch((err) => logOnce($, err))
  // The dig at the Ruins of Alph and its helper, once the Box, the party, and the Ranch are read;
  // the buddies, read later, settle it again within a sync
  await readDig($).catch((err) => logOnce($, err))
  if (readersOn()) await readRuinsWork($).catch((err) => logOnce($, err))
  // Read anew, the save's own, or none so a change reads it first, as one restored may have none
  S.gardenWork = null
  if (gardenOn()) await readGardenWork($).catch((err) => logOnce($, err))
  if (incubatorHelpersOn()) await Promise.all([readIncubatorWork($), savedIncubator($)]).catch((err) => logOnce($, err))
  if (couriersOn()) await readCourierWork($).catch((err) => logOnce($, err))
  if (centerOn()) await readCenterWork($).catch((err) => logOnce($, err))
  if (dojoOn()) await readDojoWork($).catch((err) => logOnce($, err))
  if (iceOn()) await readIceWork($).catch((err) => logOnce($, err))
  if (forgeOn()) await readForgeWork($).catch((err) => logOnce($, err))
  // Last, as what the tabs and Settings show hangs on all of the above
  await loadOptionsSeen($, [...tabOptions(), ...settingOptions(), ...(phoneOpen() ? [PHONE_OPTION] : []), ...(labOpen() ? [LAB_OPTION] : [])])
}

// The mon loaded from the save goes on show: a parked one's meters pick up where they
// stopped, and one that ran away or was lost gives its place to the next
export async function settleShown($) {
  // In Trainer mode a mon not in the box gives its place to the highest level one that is
  if (!(await showForMode($))) await keepVariantEarned($)
  if (S.stats[S.mon]?.parked && !isGone(S.mon)) {
    unpark(S.mon)
    await saveStats($, [S.mon]).catch((err) => logOnce($, err))
  }
  if (isGone(S.mon)) await leaveBand($).catch((err) => logOnce($, err))
  // An evolution due when the save was last left, its level's or a trade's, comes due again
  else S.evolveDue = dueEvolution()
  // The mon on show and the party have joined it, from 1.4.5, so their balls are kept for good,
  // those in it from before the update too
  await keepBalls($, [S.mon, ...partyList()]).catch((err) => logOnce($, err))
}
