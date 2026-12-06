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
import { AUTOS, autoKey, COZY_AUTOS, cozyAutosOf } from '../autopilot.js'
import { inkFor } from '../band.js'
import { unpark } from '../meters.js'
import { IMAGE_MODES } from '../paint.js'
import { listJohto, MONS, VARIANTS } from '../sprites.js'
import { goldSilver } from '../johto.js'
import { S } from '../state.js'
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
import { applyDex, markMissedEvolutions, saveStats } from './saving.js'
import { keepVariantEarned, leaveBand, showForMode } from './switching.js'
import { errandsOf } from '../errands.js'
import { loadHidden } from './errands.js'
import { storyOf } from '../story.js'
import { focusOf } from '../focus.js'
import { tellKeyItems } from './keynews.js'
import { isVersion } from '../news.js'
import { loadLook } from './looking.js'
import { claimHatch, hatchStale } from './hatching.js'
import { dueEvolution } from '../records.js'
import { backupsLoaded, RESTORED_KEY, restoredOf } from '../backups.js'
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
import { seedOf } from '../ranch.js'

export async function loadPartyPicks($) {
  const saved = await $.store.get('partyPicks')
  S.partyPicks = Array.isArray(saved) ? saved.filter((name) => MONS.includes(name)) : null
  const types = await $.store.get('agentTypes')
  S.agentTypes = Array.isArray(types) ? types.filter((type) => typeof type === 'string') : []
  const agents = await $.store.get('partyAgents')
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
  const savedSize = await get('size')
  const savedMonSize = await get('monSize')
  const savedImages = await get('images')
  const savedMotion = await get('motion')
  const autos = { ...S.autos }
  for (const name of AUTOS) {
    const saved = await get(autoKey(name))
    autos[name] = typeof saved === 'boolean' ? saved : null
  }
  return {
    wander: (await get('wander')) !== false,
    emojiOn: (await get('emoji')) === true,
    size: Object.hasOwn(SIZES, savedSize) ? savedSize : S.size,
    monSize: Object.hasOwn(MON_SIZES, savedMonSize) ? savedMonSize : 'medium',
    imageMode: Object.hasOwn(IMAGE_MODES, savedImages) ? savedImages : S.imageMode,
    motion: Object.hasOwn(MOTIONS, savedMotion) ? savedMotion : S.motion,
    // Off unless turned on, so an evolution waits to be seen and chosen, a milestone kept in view
    autoEvolve: (await get('autoEvolve')) === true,
    stoneButton: (await get('stoneButton')) !== false,
    autoGarden: (await get('autoGarden')) !== false,
    autos,
    cozyAutos: cozyAutosOf(await get(COZY_AUTOS)),
    bugsOn: (await get('bugs')) !== false,
    weatherOn: (await get('weather')) !== false,
    updateNotes: (await get('updateNotes')) !== false,
    eventsOn: (await get('events')) !== false,
    // Off unless turned on, so Professor Oak takes the mon he asks for by himself
    specimenAsk: (await get('specimenAsk')) === true,
    capsuleOn: (await get('capsuleTopics')) !== false,
  }
}
// The birthday as saved, sound or none, and whether it's still to be asked
export async function birthdayOf($) {
  const saved = await $.store.get('birthday')
  const birthday = Array.isArray(saved) && saved.length === 2 ? saved : null
  return { birthday, askBirthday: (await $.store.get('askBirthday')) === true && !birthday }
}
// What those settings come to, to tell a change by
export const settingsMark = () => JSON.stringify([S.wander, S.emojiOn, S.size, S.monSize, S.imageMode, S.motion, S.autoEvolve, S.stoneButton, S.autoGarden, S.autos, S.cozyAutos, S.bugsOn, S.weatherOn, S.updateNotes, S.eventsOn, S.specimenAsk, S.capsuleOn])

// Take the save from the store: as a session starts, and once a backup is restored
export async function loadSave($) {
  // The clock as the save loads, for what it reads by the day: an outfit of the year's days
  S.nowMs = await $.clock.now()
  // The last restore, any session's, as this save has it, so a newer one is loaded as it comes
  S.restoredSeen = restoredOf(await $.store.get(RESTORED_KEY))
  backupsLoaded()
  S.cozyRanchTold = false
  // Counts gathered for the save before this one, if any, are not this one's
  forgetWaiting()
  await loadCustom($).catch((err) => logOnce($, err))
  // Johto's mons the box holds listed before the partner, the party, and the buddies are read
  // from them, and the rest once the journey and the mode are read, if Johto is open
  const box = await $.store.get('stats')
  listJohto(Object.keys(box && typeof box === 'object' ? box : {}))
  const savedMon = await $.store.get('mon')
  if (MONS.includes(savedMon)) S.mon = savedMon
  S.seenPick = savedMon ?? null
  S.syncOn = (await $.store.get('sync')) === true
  S.nuzlockeOn = (await $.store.get('nuzlocke')) === true
  await loadPartyPicks($)
  const savedVariant = await $.store.get('variant')
  if (VARIANTS.includes(savedVariant)) S.variant = savedVariant
  await readSettings($)
  const bonds = await $.store.get('buddyBonds')
  S.pairBonds = bonds && typeof bonds === 'object' ? bonds : {}
  S.mapOn = (await $.store.get('kantoMap')) === true
  S.bikeOn = (await $.store.get('bicycle')) !== false
  S.errands = errandsOf(await $.store.get('errands'))
  await loadHidden($)
  S.story = storyOf(await $.store.get('story'))
  S.toastsImportant = (await $.store.get('toasts')) === 'important'
  const savedLanguage = await $.store.get('language')
  S.language = languageOf(savedLanguage)
  const focus = focusOf(await $.store.get('focus'))
  S.focusUntil = focus.until
  // The call runs of the session that ended a turn last, taken up once a session
  await takeRuns($)
  S.focusMinutes = focus.minutes
  // The kinds caught as this save has them, none kept from before it
  S.caughtKinds = []
  applyDex(await $.store.get('dex'))
  S.streak = await $.store.get('streak')
  const away = await $.store.get('specimen')
  S.labAway = typeof away?.name === 'string' && Number.isFinite(away.until) ? away.name : null
  S.labAsking = typeof away?.name === 'string' && !Number.isFinite(away.until) ? away.name : null
  S.streakBest = Number(S.streak?.best) || 0
  S.masterBallsUsed = ballsUsedOf(await $.store.get('masterBall'))
  await loadGyms($)
  await loadLeague($)
  await loadRematches($)
  await loadTower($)
  await loadRoute($)
  await loadRoster($)
  await loadCelebi($)
  await loadUnown($)
  await readAlph($)
  setProbe((await $.store.get('debug')) === true, await $.clock.now())
  Object.assign(S, await birthdayOf($))
  S.cared = await caredOf($)
  // The picker starts at the birthday saved
  if (S.birthday) S.birthdayDraft = [...S.birthday]
  // The pane is on unless /pokemon pane or closing it by hand put the mon back in the band
  S.paneOn = (await $.store.get('pane')) !== false
  // Unfolded unless folded, so a new trainer sees the tabs' buttons without looking for the ⋯
  S.paneButtonsOpen = (await $.store.get('paneButtons')) !== false
  S.todayOpen = todayOpenOf(await $.store.get('todayOpen'))
  S.ranchOnBand = (await $.store.get('ranchOnBand')) === true
  // The ranch's layout as any session picked it, as the terrain's places hang on it
  S.ranchSeed = seedOf(await $.store.get('ranchSeed'))
  // The year last reviewed, as a review tab the desktop opens again with the session shows it
  const reviewed = Number(await $.store.get('yearShown'))
  if (reviewed >= new Date(S.nowMs).getFullYear() - 1) S.reviewYear = reviewed
  // Read from scratch, so a backup brought back without the Ranch's progress starts it over rather
  // than this session's points, kept for a lost file alone, going back in
  Object.assign(S, { ranchPoints: 0, ranchKinds: [], ranchPals: {} })
  await readRanchProgress($)
  S.dexTypesOpen = (await $.store.get('dexTypesOpen')) === true
  S.dexLegendsOpen = (await $.store.get('dexLegendsOpen')) === true
  S.dexShow = dexShowOf(await $.store.get('dexShow'))
  S.dexOrder = dexOrderOf(await $.store.get('dexOrder'))
  S.dexRegion = dexRegionOf(await $.store.get('dexRegion'))
  await loadChain($)
  S.mapLegendOpen = (await $.store.get('mapLegendOpen')) === true
  await readOpen($, 'cardOpen')
  await readOpen($, 'tabsOpen')
  S.openTabs = new Set((await $.ui.panes().catch(() => [])).map((pane) => pane.id))
  const folded = await $.store.get('settingsFolded')
  // A new player's Settings, a save with no mon yet, start with every section folded away, kept so
  // for every session after
  S.settingsFolded = Array.isArray(folded) ? folded.filter((title) => typeof title === 'string') : savedMon == null ? [...FOLDED_AT_START] : []
  // A write gone wrong never holds the load up: the folds stay for this session all the same
  if (!Array.isArray(folded) && savedMon == null) await $.store.set('settingsFolded', S.settingsFolded).catch((err) => logOnce($, err))
  // The kinds researched as saved, for the Oval Charm from the start
  countResearched(researchFrom(await $.store.get('research')))
  const savedWidth = await $.store.get('paneWidth')
  S.paneWidth = Number.isInteger(savedWidth) && savedWidth > 0 ? savedWidth : null
  const savedStats = await $.store.get('stats')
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
  S.restedTurns = Number(await $.store.get('rested')) || 0
  S.luckyTurns = Number(await $.store.get('lucky')) || 0
  S.sootheTurns = Number(await $.store.get('soothe')) || 0
  // An Egg left hatching when its session closed hatches here, claimed so no other session
  // hatches it too, unless a session hatching it now has it, and so does a present left opening
  const hatching = S.egg?.hatching && hatchStale(S.egg) ? await claimHatch($, S.egg) : null
  if (hatching) S.egg = hatching
  S.hatching = hatching ? { start: S.tick } : null
  S.opening = S.presents[0]?.opening && (await claimOpening($, { leftOpening: true })) ? { start: S.tick } : null
  // Trainer and Cozy mode start a save with no mon yet by choosing a partner
  S.choosing = mode !== 'free' && savedMon == null && boxEmpty()
  // A new save speaks the system's language from its welcome on, kept so every session agrees
  if (savedLanguage == null && savedMon == null && Object.keys(S.stats).length === 0) {
    S.language = systemLanguage()
    await $.store.set('language', S.language)
  }
  // A save loaded starts with no walk and no secret starter found, as a welcome begun again does
  S.trainerWalk = null
  S.trainerCalls = []
  S.walksHad = null
  welcomeAfresh()
  await loadTrainerName($)
  S.tutorial = (await $.store.get('tutorial')) === true
  S.oakNews = oakNewsLoaded(await $.store.get('oakNews'))
  S.guided = (await $.store.get('guided')) === true
  const before = await $.store.get('newsBefore')
  S.newsBefore = isVersion(before) ? before : null
  const seen = await $.store.get('tipsSeen')
  S.tipsSeen = Array.isArray(seen) ? seen : []
  // Key items earned with no session to tell them, told; a save meeting this for the first
  // time holds all its own told already
  await tellKeyItems($).catch((err) => logOnce($, err))
  // The legend's place the journey is at known, and Professor Oak's word of one it reaches
  // tomorrow, as a session starts late
  S.legendRest = restOf(await $.store.get('legendRest'))
  S.gateWait = gateWaitOf(await $.store.get('gateWait'))
  S.flashGift = (await $.store.get('flashGift')) === true
  S.birdsDue = birdsOf(await $.store.get('birdsDue'))
  await trailHere($).catch((err) => logOnce($, err))
  await hintLegendAhead($, (await $.store.get('dex')) ?? {}).catch((err) => logOnce($, err))
  await loadLook($).catch((err) => logOnce($, err))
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
}
