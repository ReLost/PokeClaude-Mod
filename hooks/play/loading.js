// Loading a session: the save read in, the mon shown as the session settles, the party's
// picks, and the theme's ink.

import { gateWaitOf } from '../gatewait.js'
import { caredOf } from './archiving.js'
import { hintLegendAhead } from './legendnews.js'
import { restOf, trailHere } from './legends.js'
import { birdsOf } from './birds.js'
import { readCardOpen } from './cardpane.js'
import { forgetWaiting } from './journaling.js'
import { INKS } from '../art.js'
import { AUTOS, autoKey, COZY_AUTOS, cozyAutosOf } from '../autopilot.js'
import { inkFor } from '../band.js'
import { unpark } from '../meters.js'
import { IMAGE_MODES } from '../paint.js'
import { MONS, VARIANTS } from '../sprites.js'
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
import { loadTrainer, tellBagMoved, tellChallenges } from './trainerlevel.js'
import { claimOpening } from './presents.js'
import { loadGyms } from './gyms.js'
import { loadLeague, loadRoster } from './league.js'
import { loadRematches, loadTower } from './challenges.js'
import { setProbe } from './probe.js'
import { loadRoute } from './routing.js'
import { markMissedEvolutions, saveStats } from './saving.js'
import { keepVariantEarned, leaveBand, showForMode } from './switching.js'
import { caughtCountOf, legendDexOf } from '../dex.js'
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
import { tabOptions } from './buttons.js'
import { dexOrderOf, dexShowOf } from '../pokedex.js'
import { loadChain } from './chaining.js'
import { settingOptions } from './settings.js'
import { takeRuns } from './callruns.js'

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

// Take the save from the store: as a session starts, and once a backup is restored
export async function loadSave($) {
  // The clock as the save loads, for what it reads by the day: an outfit of the year's days
  S.nowMs = await $.clock.now()
  // The last restore, any session's, as this save has it, so a newer one is loaded as it comes
  S.restoredSeen = restoredOf(await $.store.get(RESTORED_KEY))
  backupsLoaded()
  // Counts gathered for the save before this one, if any, are not this one's
  forgetWaiting()
  await loadCustom($).catch((err) => logOnce($, err))
  const savedMon = await $.store.get('mon')
  if (MONS.includes(savedMon)) S.mon = savedMon
  S.seenPick = savedMon ?? null
  S.syncOn = (await $.store.get('sync')) === true
  S.nuzlockeOn = (await $.store.get('nuzlocke')) === true
  await loadPartyPicks($)
  const savedVariant = await $.store.get('variant')
  if (VARIANTS.includes(savedVariant)) S.variant = savedVariant
  S.wander = (await $.store.get('wander')) !== false
  S.emojiOn = (await $.store.get('emoji')) === true
  const bonds = await $.store.get('buddyBonds')
  S.pairBonds = bonds && typeof bonds === 'object' ? bonds : {}
  const savedSize = await $.store.get('size')
  if (Object.hasOwn(SIZES, savedSize)) S.size = savedSize
  const savedMonSize = await $.store.get('monSize')
  S.monSize = Object.hasOwn(MON_SIZES, savedMonSize) ? savedMonSize : 'medium'
  const savedImages = await $.store.get('images')
  if (Object.hasOwn(IMAGE_MODES, savedImages)) S.imageMode = savedImages
  const savedMotion = await $.store.get('motion')
  if (Object.hasOwn(MOTIONS, savedMotion)) S.motion = savedMotion
  // Off unless turned on, so an evolution waits to be seen and chosen, a milestone kept in view
  S.autoEvolve = (await $.store.get('autoEvolve')) === true
  S.stoneButton = (await $.store.get('stoneButton')) !== false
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
  S.caughtCount = caughtCountOf(await $.store.get('dex'))
  S.legendDex = legendDexOf(await $.store.get('dex'))
  S.streak = await $.store.get('streak')
  S.streakBest = Number(S.streak?.best) || 0
  S.masterBallsUsed = ballsUsedOf(await $.store.get('masterBall'))
  S.autoGarden = (await $.store.get('autoGarden')) !== false
  await loadGyms($)
  await loadLeague($)
  await loadRematches($)
  await loadTower($)
  await loadRoute($)
  await loadRoster($)
  setProbe((await $.store.get('debug')) === true, await $.clock.now())
  for (const name of AUTOS) {
    const saved = await $.store.get(autoKey(name))
    S.autos[name] = typeof saved === 'boolean' ? saved : null
  }
  S.cozyAutos = cozyAutosOf(await $.store.get(COZY_AUTOS))
  S.bugsOn = (await $.store.get('bugs')) !== false
  S.weatherOn = (await $.store.get('weather')) !== false
  S.updateNotes = (await $.store.get('updateNotes')) !== false
  S.eventsOn = (await $.store.get('events')) !== false
  const birthday = await $.store.get('birthday')
  S.birthday = Array.isArray(birthday) && birthday.length === 2 ? birthday : null
  S.askBirthday = (await $.store.get('askBirthday')) === true && !S.birthday
  S.cared = await caredOf($)
  // The picker starts at the birthday saved
  if (S.birthday) S.birthdayDraft = [...S.birthday]
  // The pane is on unless /pokemon pane or closing it by hand put the mon back in the band
  S.paneOn = (await $.store.get('pane')) !== false
  // Unfolded unless folded, so a new trainer sees the tabs' buttons without looking for the ⋯
  S.paneButtonsOpen = (await $.store.get('paneButtons')) !== false
  S.todayOpen = todayOpenOf(await $.store.get('todayOpen'))
  S.dexTypesOpen = (await $.store.get('dexTypesOpen')) === true
  S.dexLegendsOpen = (await $.store.get('dexLegendsOpen')) === true
  S.dexShow = dexShowOf(await $.store.get('dexShow'))
  S.dexOrder = dexOrderOf(await $.store.get('dexOrder'))
  await loadChain($)
  S.mapLegendOpen = (await $.store.get('mapLegendOpen')) === true
  await readCardOpen($)
  S.openTabs = new Set((await $.ui.panes().catch(() => [])).map((pane) => pane.id))
  const folded = await $.store.get('settingsFolded')
  S.settingsFolded = Array.isArray(folded) ? folded.filter((title) => typeof title === 'string') : []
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
  await tellBagMoved($, levelWasSaved).catch((err) => logOnce($, err))
  await tellChallenges($, levelWasSaved).catch((err) => logOnce($, err))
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
  await loadOptionsSeen($, [...tabOptions(), ...settingOptions()])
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
