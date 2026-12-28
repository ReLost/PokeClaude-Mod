// /pokemon: every option, sent on to what does it.

import { markDay } from './archiving.js'
import { autoEvolves, autoUpTo, AUTOS, isAuto, saveAuto } from '../autopilot.js'
import { backUp, restore } from '../backups.js'
import { dailyLine } from '../daily.js'
import { clearAlert } from '../bubble.js'
import { buddyNamed, canShowBuddy } from '../buddy.js'
import {
  asleepFoeReply, attackCommand, buddyFights, careReply, evolvingReply, movesText, nicknameCommand, releaseCommand, waitsForCare,
  waitsForEvolution,
} from '../commands.js'
import { dexKey } from '../dex.js'
import { DIFFICULTIES, difficultyOf } from '../difficulty.js'
import { aWildName } from '../encounter.js'
import { journalOf, journalText } from '../journal.js'
import { leadWild } from '../layout.js'
import { departed } from '../johto.js'
import { iconsFor, isFull, isHappiest, park, statNow } from '../meters.js'
import { PET_TICKS } from '../constants.js'
import { berrySharers, eventBerry, feed, pet, startTrick } from '../motion.js'
import { cozyAside, currentMode, MODES } from '../modes.js'
import { andList, displayName, orList, withMonKeys } from '../names.js'
import { applyImageMode, IMAGE_MODES } from '../paint.js'
import { questsText } from '../quests.js'
import { conditionOf, downReply, goneLine, healingReply, heldItems, levelOf, nameOf, readyToEvolve, settleHeal, tricksOf } from '../records.js'
import { MONS, VARIANTS } from '../sprites.js'
import { S } from '../state.js'
import { boxEmpty, hasRunAway, inBox, isAsleep, isAway, isDead, isDown, isFainted, isGone, isGuest, isTuckedIn, markActive } from '../status.js'
import { gardenCommand } from './gardenpane.js'
import { incubatorCommand } from './labpane.js'
import { takeGardenBerry } from './garden.js'
import { latestNewsText, NEWS, newsText } from '../news.js'
import { installedCommand, updateCheckCommand, updateCommand, updateNotesCommand } from './updates.js'
import { isOpen, lockedAt, OPENED_BY, roadmapLines, shutReply } from '../trainerlevel.js'
import { lookCommand } from './looking.js'
import { trainerLevelCommand } from './trainerlevel.js'
import { bagText, boxText, dexText, HELP, helpText, settingsText, startHelpText, statsText, toggleAsked, usageOf, WHILE_CHOOSING } from '../texts.js'
import { isHere, isOnStage } from '../wild.js'
import { runOn } from '../workdays.js'
import { yearText, yearView } from '../yearly.js'
import { MON_SIZES, SIZES } from '../zoom.js'
import { fleeWild, throwBall } from './battling.js'
import { chainFled } from './chaining.js'
import { MOTIONS } from './blitting.js'
import { anniversaryCommand, metCommand } from './anniversary.js'
import { buddyCare, buddyCommand, playCommand, removeBuddies } from './buddying.js'
import { petLineFor, sleepPetLine } from '../petlines.js'
import { logOnce } from './errors.js'
import { oakExplains, oakTellsMode } from './lore.js'
import { evolveCommand, stopEvolution } from './evolving.js'
import { loadCustom } from './fetching.js'
import { applyMode, modeBusy } from './modes.js'
import { diaryOf, diaryText, DIARY_TITLE } from '../diary.js'
import { rumoursOf, rumoursText } from '../rumours.js'
import { forfeitGym, gymSwitched, gymsText, loadGyms, startGym, switchable, switchRowCommand, viewGyms } from './gyms.js'
import { challengeView, rematchCommand, towerCommand } from './challenges.js'
import { loadLeague } from './league.js'
import { giftCommand, redeemCommand } from './gifting.js'
import { tradeCommand } from './trading.js'
import { binRelease, keepSake, takeBackCommand } from './releasing.js'
import { bagNow, putBack, shownBag } from './bag.js'
import { sendAsked } from './labwork.js'
import { mapCommand, placeCommand, travelCommand } from './routing.js'
import { johtoCommand } from './departing.js'
import { johtoIntroCommand } from './johtointro.js'
import { guideCommand, noteWords, oakNotesOf, withIntro } from './guide.js'
import { loadedWithin } from './loaded.js'
import { daycarePair, hatchCommand } from './hatching.js'
import { openCommand, presentCommand } from './presents.js'
import { faultCommand } from './buttons.js'
import { letterCommand } from './letters.js'
import { grandparentsCommand } from './grandparents.js'
import { backCommand, pastCommand } from './celebi.js'
import { capsuleCommand } from './capsule.js'
import { teamVisitCommand } from './teamvisits.js'
import { answerQuiz, quizCommand } from './quiz.js'
import { answerTypeQuiz, namesType, typeQuizCommand } from './typequiz.js'
import { answerLoreQuiz, loreQuizCommand, namesLetter } from './lorequiz.js'
import { centerCommand, killCommand, nuzlockeCommand, reviveCommand, stillHealing } from './health.js'
import { chooseHint, chooseStarter, chooseWelcomeMode, chooseWelcomeOpen, loadTrainerName, nameCommand, welcomeAfresh, welcomeMode } from './onboarding.js'
import { todayCommand } from './today.js'
import {
  openBagPane, openBoxPane, openDexPane, openGardenPane, openGymsPane, openJournalPane, openNewsPane, openSettingsPane, openYearPane, paneCommand, panesChanged, widthCommand, yearSave,
} from './panes.js'
import { questEvent, todaysQuests } from './quests.js'
import { forgetCaught, freshen, saveMon, saveRecords } from './saving.js'
import { checkCommand } from './checkup.js'
import { friendCommand, visitCommand } from './friending.js'
import { cheerCommand, isKudos, openKudos, thanksCommand } from './kudos.js'
import { catchUpBeat, setAsleep } from './sessions.js'
import { birthdayCommand, eventCommand, wildCommand } from './spawning.js'
import { fishCommand } from './fishing.js'
import { newCommand, showForMode, showInstead } from './switching.js'
import { assignCommand, partyCommand, partyModeCommand, partyOrderCommand, partyText } from './teams.js'
import { backupCommand, cardCommand, favoriteCommand, restoreCommand } from './trainer.js'
import { setProbe } from './probe.js'
import { useCommand } from './using.js'
import { hasKey, KEY_ITEMS } from '../keyitems.js'
import { legendRows } from './legends.js'
import { errandCommand, errandEvent, pickCommand, truckCommand } from './errands.js'
import { storyCommand } from './story.js'
import { callFeedWalk } from './trainerwalking.js'
import { FOCUS_MINUTES, focusOn } from '../focus.js'
import { photoCommand } from './photo.js'
import { callCommand, ringHeld, ringIn } from './calling.js'
import { LANGUAGES, t } from '../i18n.js'
import { openDiaryPane, openLabPane, openRoomPane, openRumoursPane, registerCommand, retitleTabs } from './panes.js'
import { FED_BY_HAND, markStep, PETTED_BY_HAND } from './tips.js'
import { labData, labText } from './labpane.js'
import { eatSandwich, roomData, roomText } from './roompane.js'
import { bySurface } from '../surface.js'
import { keptMoved } from './ranch.js'
import { researchCommand } from './researching.js'
import { endPreview, pickLetter, previewCommand } from './unown.js'
import { alphDebugCommand, elmRangToday, readRiddle, tuneIn } from './alph.js'
import { spellCommand } from './ruinsnotes.js'
import { digCommand } from './ruinsdig.js'
import { readerCommand } from './ruinswork.js'
import { joyCommand } from './centerwork.js'
import { dojoCommand } from './dojowork.js'
import { iceCommand, takeIceCream } from './icework.js'
import { forgeCommand } from './forgework.js'
import { kurtCommand } from './apricorns.js'
import { monPetted } from './growth.js'
import { courierCommand } from './courierwork.js'
import { dayKey } from '../dates.js'
import { AUTO_GARDEN_KEY, BICYCLE_KEY, BUGS_KEY, DEBUG_KEY, DEX_KEY, DIARY_KEY, DIFFICULTY_KEY, EMOJI_KEY, EVENTS_KEY, FEEDS_KEY, FOCUS_KEY, FOES_FIGHT_KEY, GRAVEYARD_KEY, IMAGES_KEY, JOURNAL_KEY, KANTO_MAP_KEY, LANGUAGE_KEY, MODE_KEY, MON_SIZE_KEY, MOTION_KEY, NEEDS_KEY, OAK_NOTES_KEY, PARTY_AGENTS_KEY, PARTY_PICKS_KEY, PETS_KEY, PROBE_KEY, QUESTING_KEY, RUMOURS_KEY, SHOW_ALL_KEY, SIZE_KEY, SPECIMEN_ASK_KEY, STATS_KEY, STONE_BUTTON_KEY, STREAK_KEY, SYNC_KEY, TOASTS_KEY, VARIANT_KEY, WANDER_KEY, WEATHER_KEY } from '../storekeys.js'

// What a fainted mon can't do, and what a mon that's gone can't do either
const DOWN_WAITS = ['pet', 'feed', 'attack', 'catch', 'evolve', 'sleep']
const GONE_WAITS = [...DOWN_WAITS, ...VARIANTS, 'nickname']

// The buddies out listed or put away, as a buddy may be out before buddies open: the welcome's
// Pikachu, refusing its ball
const buddiesPutAway = (asked) => S.buddies.length > 0 && (asked === 'buddy' || asked.startsWith('buddy off'))

// What keeps Elm's call from ringing at a debug try, as ringHeld names it
const ELM_HELD = { call: 'the call on the line ends', choosing: 'the choice open is made', wild: 'the wild Pokémon on the scene is gone', visit: 'the visit on the scene is over', phone: 'your phone opens', focus: 'Focus ends', unseen: 'the pane shows' }

// /pokemon, also run by the care buttons. In a terminal a command of a tab, once open, says the
// tab's first look ahead of its first reply.
export async function pokemonCommand($, e) {
  S.commandsRunning += 1
  S.settingWrites += 1
  const reply = await answerCommand($, e).finally(() => (S.commandsRunning -= 1))
  const verb = e.args.trim().toLowerCase().split(/\s+/)[0]
  const open = !S.choosing && lockedAt(verb) === null && !(S.cozy && COZY_ASIDE[verb])
  return open ? withIntro($, verb, reply) : reply
}

const FREE_WORDS = ['nickname', 'card', 'gift', 'redeem', 'thanks', 'cheer', 'friend', 'trade', 'new', 'language', 'birthday']
async function answerCommand($, e) {
  if (!(await loadedWithin($))) return { text: t('PokéClaude Mod is still starting. Try again in a moment.') }
  await catchUpBeat($).catch((err) => logOnce($, err))
  // A press draws the tabs again as it ends, so its command needn't as it starts
  if (S.pressesRunning === 0) panesChanged()
  // Spaces run together read as one, so `quests  off` is `quests off`
  const spaced = e.args.trim().toLowerCase().replace(/\s+/g, ' ')
  // A mon named as it reads is the mon, in the commands that take one, not where the words are
  // free, as a nickname's or a trainer's name
  const typed = FREE_WORDS.includes(spaced.split(' ')[0]) ? spaced : withMonKeys(spaced)
  // A setting asked on or off as the list shows it flips, unless it's so already
  const flips = toggleAsked(typed)
  if (flips === null) return { text: t('{option} is {value} already.', { option: typed.split(' ')[0], value: t(typed.split(' ')[1]) }) }
  // pet or feed with the shown mon's name is plain pet or feed
  const asked = flips === 'pet ' + S.mon || flips === 'feed ' + S.mon ? flips.split(' ')[0] : flips
  let reply
  // Another session may have fetched a mon since this one started
  await loadCustom($).catch(() => {})
  // A pet doesn't wake a sleeping mon, so it doesn't count as activity
  if (asked !== 'pet' || !isAsleep()) markActive()
  clearAlert()
  S.nowMs = await $.clock.now()
  // A buddy is cared for by name, whatever the shown mon is up to
  const [careVerb, careFor] = asked.split(' ')
  const cared = (careVerb === 'pet' || careVerb === 'feed') && buddyNamed(careFor)
  if (cared && canShowBuddy(cared)) {
    const before = cared.food
    const reply = await buddyCare($, cared, careVerb)
    // A berry you toss a buddy may bring your trainer over with it, as auto feed never does
    if (careVerb === 'feed' && cared.food && cared.food !== before) callFeedWalk(cared)
    return reply
  }
  if (waitsForEvolution(asked)) return evolvingReply()
  if (waitsForCare(asked)) return careReply()
  const verb = asked.split(' ')[0]
  // A thanks or cheer to open goes as thanks and cheers do, not as a Mystery box
  const kudos = verb === 'redeem' && isKudos(asked.slice('redeem'.length))
  // A table's own entries only: a word like "constructor" is no option of either
  const own = (table) => (Object.hasOwn(table, verb) ? table[verb] : undefined)
  const asideOf = kudos ? COZY_ASIDE.thanks : own(COZY_ASIDE)
  const openedBy = kudos ? OPENED_BY.thanks : own(OPENED_BY)
  if ((S.choosing ? welcomeMode() === 'cozy' : S.cozy) && asideOf) return cozyAside(asideOf)
  // The welcome's choices, as the difficulty, are open while a partner is chosen
  if (openedBy && !isOpen(openedBy) && !(S.choosing && WHILE_CHOOSING.includes(verb)) && !buddiesPutAway(asked)) return shutReply(openedBy)
  const blocked = (DOWN_WAITS.includes(verb) || (isGone(S.mon) && GONE_WAITS.includes(verb))) && !buddyFights(asked)
  if (asked !== 'attack list' && isDown() && blocked) {
    // Healed or caught back in another session since the last sync, it carries on
    await freshen($, [S.mon])
    if (isDown()) return downReply()
  }
  // Until a partner is chosen, only choosing and a few settings answer
  if (S.choosing && !WHILE_CHOOSING.includes(verb)) return { text: chooseHint() }
  if (MONS.includes(asked)) {
    await freshen($, [asked])
    if (S.trainerMode && !inBox(asked)) return { text: t("{name} isn't in your box. In Trainer mode you show only the mons you've caught, hatched, or raised: /pokemon box lists them.", { name: displayName(asked) }) }
    if (isDead(asked)) return { text: t('{name} is gone. Catch a new one in the wild to raise it again.', { name: displayName(asked) }) }
    if (hasRunAway(asked)) return { text: goneLine(asked) }
    // Into a trainer's battle steps only a mon of the box fit to fight: none fainted, healing, away,
    // nor a guest
    if (asked !== S.mon && S.wild?.trainer && S.wild.phase !== 'fleeing' && !switchable(asked)) return { text: t("{name} can't battle right now.", { name: displayName(asked) }) }
    if (asked !== S.mon && (await stillHealing($))) return healingReply()
    // A buddy shown in its place is no longer a buddy
    if (buddyNamed(asked)) await removeBuddies($, [asked])
    const refused = await showInstead($, asked)
    // In a gym battle it steps in for the one that was fighting
    gymSwitched()
    if (refused) return { text: refused }
  } else if (asked === 'choose' || asked.startsWith('choose ')) {
    return chooseStarter($, asked.slice('choose'.length).trim())
  } else if (asked === 'mode' || asked.startsWith('mode ')) {
    return modeCommand($, asked.slice('mode'.length).trim())
  } else if (asked === 'new' || asked.startsWith('new ')) {
    if (S.trainerMode) return { text: t('Fetching mons is for free mode. In Trainer mode new mons come from the wild and from Eggs. /pokemon mode free switches.') }
    if (await stillHealing($)) return healingReply()
    return newCommand($, asked.slice('new'.length).trim())
  } else if (VARIANTS.includes(asked)) {
    if (S.trainerMode && asked === 'shiny' && !(await $.store.get(DEX_KEY))?.[dexKey(S.mon)]?.shiny) {
      return { text: t('In Trainer mode a mon shows shiny only once you caught or hatched one shiny. {name} stays in its colors.', { name: displayName(S.mon) }) }
    }
    S.variant = asked
    await $.store.set(VARIANT_KEY, S.variant)
  } else if (asked === 'wander') {
    S.wander = !S.wander
    S.wanderTarget = null
    await $.store.set(WANDER_KEY, S.wander)
    return { text: t(S.wander ? '{name} is free to wander.' : '{name} is heading home.', { name: nameOf(S.mon) }) }
  } else if (asked === 'pet') {
    await markStep($, PETTED_BY_HAND)
    return petMon($)
  } else if (asked === 'feed') {
    // A feed you start may bring your trainer over with the berry, as auto feed never does
    const before = S.food
    const reply = await feedMon($)
    if (S.food && S.food !== before) {
      callFeedWalk()
      await markStep($, FED_BY_HAND)
    }
    return reply
  } else if (asked === 'sleep') {
    const name = nameOf(S.mon)
    if (isTuckedIn()) {
      await setAsleep($, false)
      return { text: t('{name} wakes up.', { name }) }
    }
    if (S.turnRunning) return { text: t("{name} can't sleep while Claude is working.", { name }) }
    await setAsleep($, true)
    return { text: t('{name} curls up and falls asleep. Its meters drain slower until Claude starts working.', { name }) }
  } else if (S.wild?.asleep && (asked === 'catch' || asked === 'attack' || asked.startsWith('attack '))) {
    return asleepFoeReply()
  } else if (asked === 'attack' || asked.startsWith('attack ')) {
    return attackCommand(asked.slice('attack'.length).trim())
  } else if (asked === 'catch') {
    return throwBall($)
  } else if (asked === 'run') {
    if (!S.wild || S.wild.phase === 'fleeing') return { text: t("There's no wild Pokémon here.") }
    if (S.wild.trainer) return forfeitGym($)
    if (S.wild.phase === 'throw') return { text: t('Wait for the move to end.') }
    // Running from one of a shiny chain's species ends the chain
    if (isOnStage(S.wild)) chainFled($, S.wild).catch((err) => logOnce($, err))
    fleeWild($, true)
    return { text: t('Got away safely!') }
  } else if ((asked === 'fish' || asked.startsWith('fish ')) && (reply = await fishCommand($, asked.slice('fish'.length).trim()))) {
    return reply
  } else if ((asked === 'wild' || asked.startsWith('wild ')) && (reply = await wildCommand($, asked.slice('wild'.length)))) {
    return reply
  } else if (asked === 'kill' && (reply = await killCommand($))) {
    return reply
  } else if (asked === 'fault' && (reply = await faultCommand($))) {
    return reply
  } else if (asked === 'letter' && (reply = await letterCommand($))) {
    return reply
  } else if (asked === 'grandparents' && (reply = await grandparentsCommand($))) {
    return reply
  } else if ((asked === 'past' || asked.startsWith('past ')) && (reply = await pastCommand($, asked.slice('past'.length).trim()))) {
    return reply
  } else if ((asked === 'teamvisit' || asked.startsWith('teamvisit ')) && (reply = await teamVisitCommand($, asked.slice('teamvisit'.length)))) {
    return reply
  } else if (asked === 'quiz' && (reply = await quizCommand($))) {
    return reply
  } else if (asked === 'typequiz' && (reply = await typeQuizCommand($))) {
    return reply
  } else if (asked === 'lorequiz' && (reply = await loreQuizCommand($))) {
    return reply
  } else if (asked.startsWith('guess ')) {
    // In Cozy mode the answer says the quiz is set aside
    // A type answers the type quiz, as no mon is named like one, and a, b or c the lore quiz
    const pick = asked.slice('guess '.length).trim()
    if (namesLetter(pick)) return answerLoreQuiz($, pick)
    return namesType(pick) ? answerTypeQuiz($, pick) : answerQuiz($, pick)
  } else if ((asked === 'place' || asked.startsWith('place ')) && (reply = await placeCommand($, asked.slice('place'.length).trim()))) {
    return reply
  } else if ((asked === 'errand' || asked.startsWith('errand ')) && (reply = await errandCommand($, asked.slice('errand'.length).trim()))) {
    return reply
  } else if ((asked === 'guide' || asked.startsWith('guide ')) && (reply = await guideCommand($, asked.slice('guide'.length).trim()))) {
    return reply
  } else if ((asked === 'story' || asked.startsWith('story ')) && (reply = await storyCommand($, asked.slice('story'.length).trim()))) {
    return reply
  } else if (asked === 'pick' || asked.startsWith('pick ')) {
    return pickCommand($, asked.slice('pick'.length))
  } else if ((asked === 'present' || asked.startsWith('present ')) && (reply = await presentCommand($, asked.slice('present'.length).trim()))) {
    return reply
  } else if (asked === 'moves' || asked.startsWith('moves ')) {
    const whose = asked.slice('moves'.length).trim() || S.mon
    if (!MONS.includes(whose)) return { text: t('Unknown mon "{mon}". See /pokemon list for every mon.', { mon: whose }) }
    return movesText(whose)
  } else if (asked === 'needs') {
    S.needsOn = !S.needsOn
    await $.store.set(NEEDS_KEY, S.needsOn)
    $.ui.invalidate('ui.render')
    const name = nameOf(S.mon)
    const still = isFainted(S.mon) ? t(bySurface(" It's still fainted, so 🏥 Center in the Party tab takes it to a Pokémon Center.", " It's still fainted, so /pokemon revive takes it to a Pokémon Center.")) : ''
    return { text: t(S.needsOn ? 'Needs are on. Keep {name} fed and happy.' : "Needs are off. {name} won't get hungry or lonely.", { name }) + still }
  } else if (asked === 'emoji') {
    S.emojiOn = !S.emojiOn
    await $.store.set(EMOJI_KEY, S.emojiOn)
    $.ui.invalidate('ui.render')
    const icons = iconsFor('food').trimEnd() + ' ' + iconsFor('happiness').trimEnd()
    return { text: t(S.emojiOn ? 'The meters show emoji: {icons}' : 'The meters show text icons: {icons}', { icons }) }
  } else if (asked === 'size' || asked.startsWith('size ')) {
    const wanted = asked.slice('size'.length).trim()
    const sizes = Object.keys(SIZES).join(', ')
    if (!wanted) return { text: t('The band is {size}. Sizes: {sizes}.', { size: S.size, sizes }) }
    if (!Object.hasOwn(SIZES, wanted)) return { text: t('Unknown size "{size}". Try one of: {sizes}.', { size: wanted, sizes }) }
    S.size = wanted
    await $.store.set(SIZE_KEY, S.size)
    $.ui.invalidate('ui.render')
    return { text: t('The band is {size}.', { size: S.size }) }
  } else if (asked === 'monsize' || asked.startsWith('monsize ')) {
    const wanted = asked.slice('monsize'.length).trim()
    const sizes = Object.keys(MON_SIZES).join(', ')
    if (!wanted) return { text: t('On the desktop the mon grows at most {size}. Sizes: {sizes}.', { size: S.monSize, sizes }) }
    if (!Object.hasOwn(MON_SIZES, wanted)) return { text: t('Unknown size "{size}". Try one of: {sizes}.', { size: wanted, sizes }) }
    S.monSize = wanted
    await $.store.set(MON_SIZE_KEY, S.monSize)
    $.ui.invalidate('ui.render')
    return { text: t('On the desktop the mon grows at most {size}.', { size: S.monSize }) }
  } else if (asked === 'motion' || asked.startsWith('motion ')) {
    const wanted = asked.slice('motion'.length).trim()
    const motions = Object.keys(MOTIONS).join(', ')
    if (!wanted) return { text: t('Motion is {motion}. Choices: {motions}.', { motion: S.motion, motions }) }
    if (!Object.hasOwn(MOTIONS, wanted)) return { text: t('Unknown motion "{motion}". Try one of: {motions}.', { motion: wanted, motions }) }
    S.motion = wanted
    await $.store.set(MOTION_KEY, S.motion)
    return { text: t('Motion is {motion}.', { motion: S.motion }) }
  } else if (asked === 'images' || asked.startsWith('images ')) {
    const wanted = asked.slice('images'.length).trim()
    const modes = Object.keys(IMAGE_MODES).join(', ')
    const drawn = () => t(S.noImages ? 'half blocks' : 'images')
    if (!wanted) return { text: t('Images are {mode}, so the band draws {drawn}. Modes: {modes}.', { mode: S.imageMode, drawn: drawn(), modes }) }
    if (!Object.hasOwn(IMAGE_MODES, wanted)) return { text: t('Unknown mode "{mode}". Try one of: {modes}.', { mode: wanted, modes }) }
    S.imageMode = wanted
    await $.store.set(IMAGES_KEY, S.imageMode)
    applyImageMode()
    $.ui.invalidate('ui.render')
    return { text: t('Images are {mode}, so the band draws {drawn}.', { mode: S.imageMode, drawn: drawn() }) }
  } else if (asked === 'pane') {
    return paneCommand($, e.presentation)
  } else if (asked === 'buddy' || asked.startsWith('buddy ')) {
    return buddyCommand($, asked.slice('buddy'.length).trim())
  } else if (asked.startsWith('pet ') || asked.startsWith('feed ')) {
    const names = [S.mon, ...S.buddies.filter(canShowBuddy).map((b) => b.name)].map(nameOf)
    const said = names.length > 1 ? 'Only {names} are out to {verb}. /pokemon {verb} cares for {name}.' : 'Only {names} is out to {verb}. /pokemon {verb} cares for {name}.'
    return { text: t(said, { names: andList(names), verb, name: nameOf(S.mon) }) }
  } else if (asked === 'width' || asked.startsWith('width ')) {
    return widthCommand($, asked.slice('width'.length).trim())
  } else if (asked === 'sync') {
    S.syncOn = !S.syncOn
    await $.store.set(SYNC_KEY, S.syncOn)
    const name = nameOf(S.mon)
    if (!S.syncOn) return { text: t('Sync is off. Each session keeps the mon picked in it.') }
    // This session's mon becomes the pick the others follow
    await saveMon($)
    return { text: t('Sync is on. Every open session shows {name}, and follows the next mon you pick.', { name }) }
  } else if (asked === 'events') {
    S.eventsOn = !S.eventsOn
    await $.store.set(EVENTS_KEY, S.eventsOn)
    return { text: t(S.eventsOn ? 'Events are on: the days of the year that change the wild mons and dress the scene, your birthday too.' : 'Events are off.') }
  } else if (asked === 'weather') {
    S.weatherOn = !S.weatherOn
    await $.store.set(WEATHER_KEY, S.weatherOn)
    return { text: t(S.weatherOn ? 'Weather is on. The scene shows the time of day, and rain after a run of errors.' : 'Weather is off. The sky stays clear.') }
  } else if (asked === 'bugs') {
    S.bugsOn = !S.bugsOn
    await $.store.set(BUGS_KEY, S.bugsOn)
    return { text: t(S.bugsOn ? 'Bugs are on. A failed command may call a wild Bug-type mon.' : 'Bugs are off. A failed command calls no Bug.') }
  } else if (asked === 'stones') {
    S.stoneButton = !S.stoneButton
    await $.store.set(STONE_BUTTON_KEY, S.stoneButton)
    $.ui.invalidate('ui.render')
    return { text: t(S.stoneButton ? "A button offers a stone's or a trade's evolution from Lv. 30, or 40 for a family's third form." : bySurface("No button offers a stone's or a trade's evolution. The Bag still does.", "No button offers a stone's or a trade's evolution. /pokemon evolve and the Bag still do.")) }
  } else if (asked === 'autoevolve') {
    await saveAuto($, 'evolve', !autoEvolves())
    const name = nameOf(S.mon)
    if (!autoEvolves()) {
      S.evolveDue = null
      return { text: t('{name} waits for /pokemon evolve when it reaches its evolution level.', { name }) }
    }
    // Already at its level, it evolves once idle
    S.evolveDue = readyToEvolve()
    return { text: t('{name} evolves on its own once idle at its evolution level.', { name }) }
  } else if (asked === 'revive' || asked.startsWith('revive ')) {
    return reviveCommand($, asked.slice('revive'.length).trim())
  } else if (asked === 'nuzlocke' || asked === 'nuzlocke confirm') {
    return nuzlockeCommand($, asked === 'nuzlocke confirm')
  } else if (asked === 'evolve' || asked.startsWith('evolve ')) {
    return evolveCommand($, asked.slice('evolve'.length).trim())
  } else if (asked === 'stop') {
    return stopEvolution($)
  } else if (asked === 'stats') {
    const pets = Number(await $.store.get(PETS_KEY)) || 0
    const feeds = Number(await $.store.get(FEEDS_KEY)) || 0
    return { text: statsText(pets, feeds, daycarePair() && !S.egg ? daycarePair().map(nameOf) : null) }
  } else if (asked === 'box') {
    // List every record as last saved by any session
    const saved = await $.store.get(STATS_KEY)
    if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
    const healed = Object.keys(S.stats).filter((name) => name !== S.mon && settleHeal(name))
    if (healed.length > 0) await saveRecords($, healed)
    if (S.bandSurface === 'desktop') await openBoxPane($, true)
    const dex = await $.store.get(DEX_KEY)
    return { text: boxText(dex && typeof dex === 'object' ? dex : {}) }
  } else if (asked === 'party') {
    return { text: await partyText($) }
  } else if (asked.startsWith('party assign') || asked.startsWith('party unassign')) {
    const [, verb, ...rest] = asked.split(/\s+/)
    return assignCommand($, verb, rest)
  } else if (asked.startsWith('party up ') || asked.startsWith('party down ')) {
    const [, verb, ...rest] = asked.split(/\s+/)
    return partyOrderCommand($, verb, rest.join(' '))
  } else if (asked === 'party auto' || asked === 'party picked') {
    return partyModeCommand($, asked.slice('party '.length))
  } else if (asked.startsWith('party add') || asked.startsWith('party remove')) {
    const [, verb, ...rest] = asked.split(/\s+/)
    return partyCommand($, verb, rest.join(' '))
  } else if (asked === 'dex' || asked.startsWith('dex ')) {
    const saved = await $.store.get(STATS_KEY)
    if (saved && typeof saved === 'object') await freshen($, Object.keys(saved))
    const dex = await $.store.get(DEX_KEY)
    if (asked === 'dex' && S.bandSurface === 'desktop') await openDexPane($, true)
    const seen = dex && typeof dex === 'object' ? dex : {}
    const daily = asked === 'dex' ? dailyLine(seen, S.nowMs) : null
    const legends = asked === 'dex' && hasKey('radar') ? '\n' + t('Legends:') + '\n' + legendRows(seen).join('\n') : ''
    // The Bag read first, for the Unown Report's panels to know a fossil in it
    await bagNow($)
    return { text: dexText(seen, asked.slice('dex'.length).trim(), await $.store.get(GRAVEYARD_KEY)) + (daily ? '\n' + daily : '') + legends }
  } else if (asked === 'research' || asked.startsWith('research ')) {
    return researchCommand($, asked.slice('research'.length).trim())
  } else if (asked === 'map') {
    return mapCommand($)
  } else if (asked === 'photo') {
    return photoCommand($)
  } else if (asked === 'back') {
    return backCommand($)
  } else if (asked === 'capsule') {
    return capsuleCommand($)
  } else if (asked === 'call' || asked.startsWith('call ')) {
    return callCommand($, asked.slice('call'.length).trim())
  } else if (asked === 'travel' || asked.startsWith('travel ')) {
    return travelCommand($, asked.slice('travel'.length).trim())
  } else if (asked === 'johto intro') {
    return johtoIntroCommand($)
  } else if ((asked === 'unown preview' || asked.startsWith('unown preview ')) && (reply = await previewCommand($, asked.slice('unown preview'.length).trim()))) {
    return reply
  } else if ((asked === 'switchrow' || asked.startsWith('switchrow ')) && (reply = await switchRowCommand($, asked.slice('switchrow'.length).trim()))) {
    return reply
  } else if (asked === 'unown read' || asked.startsWith('unown read ')) {
    return readRiddle($, asked.slice('unown read'.length).trim())
  } else if (asked === 'radio') {
    return tuneIn($)
  } else if (asked === 'dig' || asked.startsWith('dig ')) {
    return digCommand($, asked.slice('dig'.length).trim())
  } else if (asked === 'reader' || asked.startsWith('reader ')) {
    return readerCommand($, asked.slice('reader'.length).trim())
  } else if (asked === 'courier' || asked.startsWith('courier ')) {
    return courierCommand($, asked.slice('courier'.length).trim())
  } else if (asked === 'joy' || asked.startsWith('joy ')) {
    return joyCommand($, asked.slice('joy'.length).trim())
  } else if (asked === 'dojo' || asked.startsWith('dojo ')) {
    return dojoCommand($, asked.slice('dojo'.length).trim())
  } else if (asked === 'icecream' || asked.startsWith('icecream ')) {
    return iceCommand($, asked.slice('icecream'.length).trim())
  } else if (asked === 'forge' || asked.startsWith('forge ')) {
    return forgeCommand($, asked.slice('forge'.length).trim())
  } else if (asked === 'kurt' || asked.startsWith('kurt ')) {
    return kurtCommand($, asked.slice('kurt'.length).trim())
  } else if ((asked === 'alph' || asked.startsWith('alph ')) && (reply = await alphDebugCommand($, asked.slice('alph'.length).trim()))) {
    if (!reply.ring) return reply
    await ringIn($)
    if (S.call?.who === 'elm') return { text: 'Professor Elm is calling on the phone.' }
    if (elmRangToday(reply.ring)) return { text: 'Professor Elm called; his words came as a toast.' }
    return { text: 'Professor Elm calls at the end of a turn once ' + (ELM_HELD[ringHeld()] ?? 'the pane is in sight, no other call goes first, and he has not called already today') + '.' }
  } else if ((asked === 'unown spell' || asked.startsWith('unown spell ')) && (reply = await spellCommand($, asked.slice('unown spell'.length).trim()))) {
    return reply
  } else if (asked.startsWith('unown ')) {
    return pickLetter($, asked.slice('unown '.length).trim())
  } else if (asked === 'johto' || asked.startsWith('johto ')) {
    return johtoCommand($, asked.slice('johto'.length).trim())
  } else if (asked === 'map on' || asked === 'map off') {
    S.mapOn = asked === 'map on'
    await $.store.set(KANTO_MAP_KEY, S.mapOn)
    panesChanged()
    $.ui.invalidate('ui.render')
    const desktopSaid = t(S.mapOn ? 'The Pokédex tab shows the map of Kanto under its mons, Fast Travel with it.' : 'The Pokédex tab has a Map button in place of the map, which opens it in a tab of its own, Fast Travel with it.')
    return { text: desktopSaid + bySurface('', t(' That is on the desktop; here /pokemon map lists the places and /pokemon travel flies to one.')) }
  } else if (asked === 'bicycle on' || asked === 'bicycle off') {
    return bicycleCommand($, asked === 'bicycle on')
  } else if (asked === 'toasts all' || asked === 'toasts important') {
    return toastsCommand($, asked === 'toasts important')
  } else if (asked === 'language' || asked.startsWith('language ')) {
    return languageCommand($, asked.slice('language'.length).trim())
  } else if (asked === 'focus' || asked.startsWith('focus ')) {
    return focusCommand($, asked.slice('focus'.length).trim())
  } else if (asked === 'birthday' || asked.startsWith('birthday ')) {
    return birthdayCommand($, asked.slice('birthday'.length).trim())
  } else if (asked === 'event') {
    return eventCommand($)
  } else if (asked === 'hatch') {
    return hatchCommand($)
  } else if (asked === 'open') {
    return openCommand($)
  } else if (asked === 'gift' || asked.startsWith('gift ')) {
    // A note keeps its words as typed
    return giftCommand($, e.args.trim().slice('gift'.length).trim())
  } else if (asked === 'trade' || asked.startsWith('trade ')) {
    return tradeCommand($, asked.slice('trade'.length).trim())
  } else if (asked === 'friend' || asked.startsWith('friend ')) {
    return friendCommand($, e.args.trim().slice('friend'.length).trim())
  } else if (asked === 'visit' && (reply = await visitCommand($))) {
    return reply
  } else if ((asked === 'play' || asked.startsWith('play ')) && (reply = await playCommand($, asked.slice('play'.length).trim()))) {
    // A buddy called over just now to bring a berry brings the mon one, as auto feed's does
    if (!S.food && S.buddies.some((b) => b.play?.kind === 'feed' && b.play.since === S.tick)) await berryBrought($, autoUpTo('food'))
    return reply
  } else if (kudos) {
    return openKudos($, asked.slice('redeem'.length).trim())
  } else if (asked === 'redeem' || asked.startsWith('redeem ')) {
    return redeemCommand($, e.args.trim().slice('redeem'.length).trim())
  } else if (asked === 'thanks') {
    return thanksCommand($)
  } else if (asked === 'cheer' || asked.startsWith('cheer ')) {
    return cheerCommand($, e.args.trim().slice('cheer'.length).trim())
  } else if (asked === 'bag') {
    if (S.bandSurface === 'desktop') await openBagPane($, true)
    return { text: bagText(await shownBag($)) }
  } else if (asked.startsWith('use ')) {
    return useCommand($, asked.slice('use'.length).trim())
  } else if (asked === 'year') {
    S.reviewYear = new Date(S.nowMs).getFullYear()
    const save = await yearSave($)
    if (S.bandSurface === 'desktop') await openYearPane($)
    return { text: yearText(yearView(save, S.reviewYear), save.dex, nameOf) }
  } else if (asked === 'center') {
    if (await stillHealing($)) return healingReply()
    return centerCommand($)
  } else if (asked === 'difficulty' || asked.startsWith('difficulty ')) {
    return difficultyCommand($, asked.slice('difficulty'.length).trim())
  } else if (asked === 'foes') {
    if (S.cozy) return { text: t('Wild mons never hit back in Cozy mode.') }
    S.foesFight = !S.foesFight
    await $.store.set(FOES_FIGHT_KEY, S.foesFight)
    return { text: t(S.foesFight ? 'Wild mons fight back: their moves take HP, and a mon with none left faints.' : 'Wild mons no longer fight back.') }
  } else if (asked === 'settings') {
    if (S.bandSurface === 'desktop') await openSettingsPane($, true)
    return { text: settingsText() }
  } else if (asked === 'garden' || asked.startsWith('garden ')) {
    if (asked === 'garden' && S.bandSurface === 'desktop') await openGardenPane($, true)
    return gardenCommand($, asked.slice('garden'.length).trim())
  } else if (asked === 'incubator' || asked.startsWith('incubator ')) {
    return incubatorCommand($, asked.slice('incubator'.length).trim())
  } else if (asked === 'autogarden') {
    S.autoGarden = !S.autoGarden
    await $.store.set(AUTO_GARDEN_KEY, S.autoGarden)
    panesChanged()
    return { text: t(S.autoGarden ? 'Auto garden is on: the garden plants its plots and picks the ripe berries for you.' : bySurface('Auto garden is off: plant and pick in the Garden tab, or /pokemon garden.', "Auto garden is off: plant and pick in the desktop app's Garden tab; /pokemon autogarden turns it back on.")) }
  } else if (asked.startsWith('auto') && AUTOS.includes(asked.slice('auto'.length))) {
    const name = asked.slice('auto'.length)
    await saveAuto($, name, !isAuto(name))
    panesChanged()
    const on = isAuto(name)
    const [onSaid, offSaid, offTerm] = AUTO_SAID[name]
    return { text: t(on && S.cozy && COZY_AUTO_ON[name] ? COZY_AUTO_ON[name] : on ? onSaid : bySurface(offSaid, offTerm ?? offSaid)) }
  } else if (asked === 'gym' || asked === 'gym kanto' || asked === 'gym johto') {
    return startGym($, asked.split(' ')[1] ?? null)
  } else if (asked === 'rematch' || asked.startsWith('rematch ')) {
    return rematchCommand($, asked.slice('rematch'.length).trim())
  } else if (asked === 'tower' || asked.startsWith('tower ')) {
    return towerCommand($, asked.slice('tower'.length).trim())
  } else if (asked === 'gyms' || asked === 'gyms johto' || asked === 'gyms kanto') {
    const region = asked.slice('gyms'.length).trim()
    // Before you set off, Kanto's are the only ones to show
    if (region === 'johto' && !departed()) return { text: t("Johto's gyms wait across the sea: /pokemon gyms shows Kanto's.") }
    if (region && departed()) viewGyms(region)
    if (S.bandSurface === 'desktop') await openGymsPane($, true)
    await loadGyms($)
    await loadLeague($)
    return { text: gymsText(await challengeView($)) }
  } else if (asked === 'oak') {
    return oakNotesCommand($)
  } else if (asked === 'lab') {
    return labCommand($)
  } else if (asked === 'room') {
    return roomCommand($)
  } else if (asked === 'rumours') {
    return rumoursCommand($)
  } else if (asked === 'diary') {
    return diaryCommand($)
  } else if (asked === 'truck') {
    return truckCommand($)
  } else if (asked === 'look' || asked.startsWith('look ')) {
    return lookCommand($, asked.slice('look'.length).trim())
  } else if (asked === 'name' || asked.startsWith('name ')) {
    // A name keeps its letters as typed
    return nameCommand($, e.args.trim().slice('name'.length))
  } else if (asked === 'today') {
    return todayCommand($)
  } else if (asked === 'trainer') {
    return { text: roadmapLines(S.trainerLevel ?? 1, S.trainerXp).join('\n') }
  } else if (asked === 'showall' || asked.startsWith('showall ')) {
    return showAllCommand($, asked.slice('showall'.length).trim())
  } else if (asked === 'news') {
    if (S.bandSurface === 'desktop') await openNewsPane($, true)
    return { text: latestNewsText(S.newsBefore) }
  } else if (asked === 'news all') {
    return { text: newsText(NEWS, S.newsBefore) }
  } else if (asked === 'update') {
    return updateCommand($)
  } else if (asked === 'update check') {
    return updateCheckCommand($)
  } else if (asked === 'updates') {
    return updateNotesCommand($)
  } else if (asked === 'specimen send') {
    return sendAsked($)
  } else if (asked === 'specimen auto' || asked === 'specimen ask') {
    S.specimenAsk = asked === 'specimen ask'
    await $.store.set(SPECIMEN_ASK_KEY, S.specimenAsk)
    return { text: t(S.specimenAsk ? 'Professor Oak asks before he borrows a mon: the Lab sends it.' : 'Professor Oak borrows a mon for his study by himself.') }
  } else if (asked === 'quests off' || asked === 'quests on') {
    S.questsOn = asked === 'quests on'
    await $.store.set(QUESTING_KEY, S.questsOn)
    return { text: t(S.questsOn ? bySurface("Quests are on. The Today strip's ▾ shows today's.", "Quests are on. /pokemon quests shows today's.") : 'Quests are off.') }
  } else if (asked === 'quests') {
    if (!S.questsOn) return { text: t('Quests are off. /pokemon quests on turns them back on.') }
    const quests = await todaysQuests($)
    return { text: questsText(quests, runOn(await $.store.get(STREAK_KEY), quests.day)) }
  } else if (asked === 'journal') {
    S.journalUnread = 0
    S.journalPage = 0
    if (S.bandSurface === 'desktop') await openJournalPane($, true)
    return { text: journalText(journalOf(await $.store.get(JOURNAL_KEY)), S.nowMs) }
  } else if (asked === 'favorite' || asked.startsWith('favorite ')) {
    return favoriteCommand($, asked.slice('favorite'.length).trim())
  } else if (asked === 'card' || asked.startsWith('card ')) {
    return cardCommand($, e.args.trim().slice('card'.length).trim())
  } else if (asked === 'backup') {
    return backupCommand($)
  } else if (asked === 'check') {
    return checkCommand($)
  } else if (asked === 'restore' || asked.startsWith('restore ')) {
    return restoreCommand($, asked.slice('restore'.length).trim())
  } else if (asked === 'release undo' || asked.startsWith('release undo ')) {
    return takeBackCommand($, asked.slice('release undo'.length).trim())
  } else if (asked === 'release' || asked.startsWith('release ')) {
    return releaseMon($, asked.slice('release'.length).trim())
  } else if ((asked === 'uncatch' || asked.startsWith('uncatch ')) && (reply = await uncatchCommand($, asked.slice('uncatch'.length).trim()))) {
    return reply
  } else if ((asked === 'met' || asked.startsWith('met ')) && (reply = await metCommand($, asked.slice('met'.length).trim()))) {
    return reply
  } else if ((asked === 'installed' || asked.startsWith('installed ')) && (reply = await installedCommand($, e.args.trim().slice('installed'.length).trim()))) {
    return reply
  } else if ((asked === 'anniversary' || asked.startsWith('anniversary ')) && (reply = await anniversaryCommand($, asked.slice('anniversary'.length).trim()))) {
    return reply
  } else if ((asked === 'trainerlevel' || asked.startsWith('trainerlevel ')) && (reply = await trainerLevelCommand($, asked.slice('trainerlevel'.length).trim()))) {
    return reply
  } else if (asked === 'nickname' || asked.startsWith('nickname ')) {
    return nicknameMon($, S.mon, e.args.trim().slice('nickname'.length))
  } else if (asked === 'list') {
    return { text: t('{n} mons: {list}', { n: MONS.length, list: MONS.join(', ') }) }
  } else if (asked === 'help') {
    return { text: startHelpText(S.choosing) }
  } else if (asked === 'help all') {
    return { text: helpText((await $.store.get(DEBUG_KEY)) === true) }
  } else if (asked === 'debug') {
    return debugCommand($)
  } else if (asked) {
    // A real option typed without what it takes is told how it goes
    return { text: usageOf(verb) ?? t('Unknown option "{option}". /pokemon help lists the options to start with, /pokemon help all every one, and /pokemon list every mon.', { option: asked }) }
  } else {
    if (isGone(S.mon)) return { text: goneLine(S.mon) + t(' /pokemon <mon> picks another, and /pokemon help lists the options.') }
    const condition = conditionOf(S.mon)
    const mode = (condition ? ', ' + condition : '') + (isTuckedIn() ? t(', asleep') : '') + (S.wander ? t(', wandering') : '') + (isHere(S.wild) ? t(', {wild} is here', { wild: aWildName() }) : '')
    const levels = t('food {food}%, happiness {happiness}%', { food: Math.round(statNow(S.mon, 'food')), happiness: Math.round(statNow(S.mon, 'happiness')) })
    const shown = nameOf(S.mon) + ' Lv. ' + levelOf(S.mon)
    return { text: t('Showing {variant} {shown}{mode} ({levels}). New here? /pokemon help lists what to start with.', { variant: t(S.variant), shown, mode, levels: S.needsOn ? levels : t('needs off') }) }
  }
  $.ui.invalidate('ui.render')
  // A mon just put on show that isn't yours says so
  const guest = MONS.includes(asked) && isGuest(S.mon) ? t(" It's a guest until you catch one.") : ''
  return { text: t('Now showing {variant} {name}.', { variant: t(S.variant), name: nameOf(S.mon) }) + guest }
}

// What /pokemon auto<name> says, turned on and off
const AUTO_SAID = {
  catch: ['Auto catch is on: a worn out wild mon gets your ball thrown at it for you.', 'Auto catch is off: throw a ball with Catch, or /pokemon catch.', 'Auto catch is off: /pokemon catch throws a ball.'],
  hatch: ['Auto hatch is on: a ready Egg hatches by itself.', 'Auto hatch is off: press Hatch, or /pokemon hatch, once the Egg is ready.', 'Auto hatch is off: /pokemon hatch hatches the Egg once it is ready.'],
  open: ['Auto open is on: a present opens as soon as it comes.', 'Auto open is off: press Open, or /pokemon open.', 'Auto open is off: /pokemon open opens a present.'],
  feed: ['Auto feed is on: a hungry mon eats a berry by itself, up to half its food. The rest, and the garden\'s berries, are yours to give.', "Auto feed is off: the berry button beside a hungry mon's food meter feeds it.", 'Auto feed is off: /pokemon feed feeds it.'],
  pet: ['Auto pet is on: a lonely mon gets petted for you, up to half its happiness. The rest is yours to give.', "Auto pet is off: a click on a lonely mon, or the 💗 button beside its meter, pets it.", 'Auto pet is off: /pokemon pet pets it.'],
}
// What auto feed and auto pet say turned on in Cozy mode, where they fill up to a feed or a pet
// short of full
const COZY_AUTO_ON = {
  feed: 'Auto feed is on: a hungry mon eats a berry by itself, up to a berry short of full. That last berry is yours to give.',
  pet: 'Auto pet is on: a lonely mon gets petted for you, up to a pet short of full. That last pet is yours to give.',
}

// Pet the mon on show, as /pokemon pet and auto pet do, the meter filled no higher than upTo
// when one is given. A mon as happy as can be, every heart filled, still enjoys it, but it
// fills no meter and doesn't count as a pet.
// One pet in TRICK_ODDS has a mon that knows tricks play one
const TRICK_ODDS = 3
// The mon an Ice Cream is being taken for, so a second pet meanwhile takes none
let takingTreat = null
export async function petMon($, upTo = null) {
  const happiest = isHappiest()
  const sleeping = isAsleep()
  pet()
  const tricks = tricksOf(S.mon)
  if (!sleeping && tricks.length > 0 && Math.random() < 1 / TRICK_ODDS) startTrick(tricks[Math.floor(Math.random() * tricks.length)], S.tick + PET_TICKS)
  const line = nameOf(S.mon) + ' ' + t(sleeping ? sleepPetLine(S.mon) : petLineFor(S.mon)) + ' ♥'
  if (happiest) return { text: line + ' ' + t('{name} is already as happy as can be.', { name: nameOf(S.mon) }) }
  // An Ice Cream from the stand goes with a pet you give, auto pet's never, nor to a sleeping mon,
  // nor a second while the first one's pet is still filling or its Ice Cream still being taken; a
  // pet of the mon on show before still filling paid first, its Ice Cream with it
  // The mon petted taken as the pet begins, as another may be put on show while it's taken
  const mon = S.mon
  if (S.pettingFills && S.pettingFills !== mon) monPetted()
  const already = (S.pettingTreat && S.pettingFills === mon) || takingTreat === mon
  S.pettingFills = mon
  S.pettingUpTo = upTo
  let treat = false
  if (!already && upTo === null && !sleeping) {
    takingTreat = mon
    try {
      treat = await takeIceCream($)
    } finally {
      if (takingTreat === mon) takingTreat = null
    }
  }
  if (S.pettingFills === mon) S.pettingTreat = already || treat
  const pets = (Number(await $.store.get(PETS_KEY)) || 0) + 1
  await $.store.set(PETS_KEY, pets)
  await markDay($, 'pet')
  questEvent($, 'pet', mon)
  errandEvent($, 'care')
  return { text: treat ? line + ' ' + t('{name} gets an Ice Cream 🍦 from the stand too!', { name: nameOf(mon) }) : line }
}

// Feed the mon on show, as /pokemon feed and auto feed do, the meters filled no higher than
// upTo when one is given. A full mon, every food icon filled, still eats the berry, but it
// fills no meter and doesn't count as a feed. The feed counts once the berry is eaten, as
// play/growth.js pays it.
export async function feedMon($, upTo = null) {
  if (isHere(leadWild())) return { text: t('Not now, {wild} is right there!', { wild: aWildName() }) }
  const full = isFull()
  // A berry from the garden goes first, unless the mon is too full to make use of it, the
  // feed fills only up to a point, which would waste it, or an event tosses its treat instead
  const grown = full || upTo !== null || eventBerry() ? null : await takeGardenBerry($)
  const berry = feed(grown ?? undefined)
  const article = /^[aeiou]/.test(berry.name) ? 'an ' : 'a '
  const tossing = grown?.heal ? 'You give {name} the Berry Juice {emoji} {shuckle} made' : grown ? 'You toss {name} {aBerry} {emoji} from your garden' : 'You toss {name} {aBerry} {emoji}'
  const tossed = t(tossing, { name: nameOf(S.mon), aBerry: article + berry.name, berry: berry.name, emoji: berry.emoji, shuckle: nameOf('shuckle') })
  if (berrySharers().length > 0) oakExplains($, 'buddyBerry').catch((err) => logOnce($, err))
  // Full, it nibbles half and drops the rest to its buddies out, or just nibbles it with none
  const sharers = full ? berrySharers() : []
  if (sharers.length > 0) {
    S.food.shareOnly = true
    S.food.upTo = upTo
    return { text: tossed + t('. {name} is already full, so it nibbles half and drops the rest to {buddies}.', { name: nameOf(S.mon), buddies: andList(sharers.map((b) => nameOf(b.name))) }) }
  }
  if (full) return { text: tossed + t('. {name} is already full, so it just nibbles it.', { name: nameOf(S.mon) }) }
  // The meters fill once it has eaten the berry
  S.food.fills = S.mon
  S.food.grown = Boolean(grown)
  S.food.upTo = upTo
  return { text: tossed }
}

// The berry a buddy just set off to bring the mon, fed now as feedMon feeds it, up to upTo, but
// carried over by the buddy, out of the sky, till it puts it down in front of the mon; a visit
// cut short lets it fall from the sky, as play/trainerwalking.js has it
export async function berryBrought($, upTo = null) {
  await feedMon($, upTo)
  if (S.food) S.food.carried = true
}

// The hidden /pokemon debug turns the debug options on, listed first in /pokemon help all, and
// off, saved for every session
// Five taps within DEBUG_TAP_MS on the corner's DEBUG word turn debug off, on the empty space
// where it stands with debug off turn it on, as /pokemon debug does, its words as a toast; a tap
// for the other side, as one left over from before it turned, starts the count anew
const DEBUG_TAPS = 5
const DEBUG_TAP_MS = 3000
export async function debugTap($, on) {
  const now = S.nowMs
  S.debugTaps = [...S.debugTaps.filter((tap) => tap.on === on && now - tap.at < DEBUG_TAP_MS), { on, at: now }]
  if (S.debugTaps.length < DEBUG_TAPS) return null
  S.debugTaps = []
  // Already as the taps ask, as another session may have turned it, nothing changes but this
  // session catching up
  const saved = (await $.store.get(DEBUG_KEY)) === true
  if (saved === on) {
    if (Boolean(S.probe) !== saved) {
      setProbe(saved, S.nowMs)
      panesChanged()
    }
    return null
  }
  const { text } = await debugCommand($)
  panesChanged()
  return text
}

async function debugCommand($) {
  if ((await $.store.get(DEBUG_KEY)) === true) {
    await $.store.delete(DEBUG_KEY)
    // The samples go with it, as they would ride in every write of the save from here on
    await $.store.delete(PROBE_KEY)
    setProbe(false)
    // A place or the guide tried in debug ends with it
    S.placeTried = null
    S.tradeTried = null
    S.guideTried = null
    S.courierAnyRank = false
    // The Ruins opened by debug shut again, as their readers and dig would work on with none caught
    S.alphDebug = false
    endPreview()
    S.kurtPreview = null
    $.ui.invalidate('ui.render')
    return { text: 'Debug is off. The probe stopped, its samples cleared from the save.' }
  }
  await $.store.set(DEBUG_KEY, true)
  // Each debug run probes afresh
  await $.store.delete(PROBE_KEY)
  setProbe(true, S.nowMs)
  $.ui.invalidate('ui.render')
  return { text: 'Debug is on. /pokemon help all lists its options first, the probe samples how drawing goes every 5 s and saves the samples once a minute, and /pokemon debug turns it off.' }
}

// The commands Cozy mode sets aside, and what they're of
const COZY_ASIDE = { truck: 'The truck at Vermilion Harbor', room: 'Your room and its decorations', dig: 'The Ruins of Alph', reader: 'The Ruins of Alph', courier: 'Your room and its decorations', joy: "Nurse Joy's helpers", dojo: 'The dojo and its training partners', icecream: 'The ice cream stand and its servers', kurt: "Apricorns and Kurt's balls", forge: "Kurt's forge and its helpers", lab: "Professor Oak's Lab and his tips", specimen: "Professor Oak's Lab and his tips", incubator: "Professor Oak's Lab and his tips", research: 'The research tasks', difficulty: 'Difficulty settings', nuzlocke: 'Difficulty settings', bag: 'Items', use: 'Items', hatch: 'Eggs', autohatch: 'Eggs', open: 'Presents', autoopen: 'Presents', present: 'Presents', gift: 'Mystery boxes', redeem: 'Mystery boxes', quests: 'Quests', gym: 'Gyms', gyms: 'Gyms', rematch: 'Gyms', tower: 'Gyms', garden: 'The garden and its berries', autogarden: 'The garden and its berries', journal: 'The journal and its notes', diary: DIARY_TITLE, rumours: "Lenny's rumours", trade: 'Trades', thanks: 'Thanks and cheers', cheer: 'Thanks and cheers' }

// /pokemon mode: Trainer mode, where only mons from the box are shown, shiny only once
// caught or hatched shiny, and mons aren't fetched; free mode, where any mon is; or Cozy
// mode, any mon with fights, fainting, items, Eggs, presents, and quests set aside
const MODE_NOW = {
  trainer: 'Trainer mode is on: you show only the mons in your box. /pokemon mode free lets you show any mon.',
  free: 'Free mode is on: you can show any mon, as a guest until you catch one. /pokemon showall on opens every feature at once, and /pokemon mode trainer shows only the mons in your box.',
  cozy: "Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and no items, Eggs, presents, quests, gyms, garden, trades, routes, errands, story, research tasks, Journal, Professor Oak's Lab, or your room. /pokemon mode trainer brings them back as they were.",
}
const MODE_SET = {
  trainer: 'Trainer mode is on: you show only the mons in your box.',
  free: [
    'Free mode is on: you can show any mon from the Pokédex, as a guest until you catch one. Features open with your Trainer level, or all at once with Open everything at once in Settings.',
    'Free mode is on: you can show any mon, as a guest until you catch one, and fetch more with /pokemon new. Features open with your Trainer level, or all at once with /pokemon showall on.',
  ],
  cozy: "Cozy mode is on: any mon, wild mons to catch that never hit back, no fainting, and items, Eggs, presents, quests, gyms, the garden, trades, the routes, errands, the story, the research tasks, the Journal, Professor Oak's Lab, and your room set aside until another mode.",
}
// What a mode set says, in the surface's words where they differ
const modeSet = (mode) => (Array.isArray(MODE_SET[mode]) ? bySurface(...MODE_SET[mode]) : MODE_SET[mode])
// /pokemon showall [on|off]: every feature open at once, whatever the Trainer level, in Free
// and Cozy mode, and back to opening with the level; Trainer mode opens them with the level
// alone, a choice saved in another mode kept for it. While a partner is chosen it is the
// welcome's choice, saved with the partner.
async function showAllCommand($, typed) {
  if (S.choosing ? welcomeMode() === 'trainer' : S.trainerMode) return { text: t('In Trainer mode every feature opens with your Trainer level. /pokemon trainer shows which.') }
  if (typed !== '' && typed !== 'on' && typed !== 'off') return { text: t('Pick on or off, like /pokemon showall on.') }
  const allOpen = typed === '' ? !(S.choosing ? S.welcomeAllOpen : S.showAll) : typed === 'on'
  if (S.choosing) chooseWelcomeOpen($, allOpen)
  else {
    S.showAll = allOpen
    await $.store.set(SHOW_ALL_KEY, S.showAll)
    await applyMode($)
    panesChanged()
    $.ui.invalidate('ui.render')
  }
  return { text: t(allOpen ? 'Every feature is open, whatever your Trainer level.' : bySurface("Features open with your Trainer level again. Settings' Trainer section shows which.", 'Features open with your Trainer level again. /pokemon trainer shows which.')) }
}

async function modeCommand($, wanted) {
  if (!wanted) return { text: t(MODE_NOW[S.choosing ? welcomeMode() : currentMode()]) }
  if (!MODES.includes(wanted)) return { text: t('Pick trainer, free, or cozy, like /pokemon mode trainer.') }
  // A welcome under way takes the mode as its own and goes on, the mode saved with the partner
  if (S.choosing) {
    chooseWelcomeMode($, wanted)
    panesChanged()
    return { text: t(modeSet(wanted)) }
  }
  const busy = modeBusy()
  if (busy) return { text: busy }
  const from = currentMode()
  await $.store.set(MODE_KEY, wanted)
  await applyMode($)
  // Trainer and Cozy mode start choosing a partner for a save with no mon in its box, the welcome
  // begun afresh
  const wasChoosing = S.choosing
  S.choosing = wanted !== 'free' && boxEmpty()
  S.partnerAgain = false
  if (S.choosing && !wasChoosing) {
    welcomeAfresh()
    await loadTrainerName($)
  }
  await showForMode($)
  // Oak tells what changes, but to a save still choosing its partner
  if (!S.choosing) await oakTellsMode($, from, wanted).catch((err) => logOnce($, err))
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: t(modeSet(wanted)) }
}

// /pokemon difficulty: the one on, or pallet or indigo, by key or name, saved
async function difficultyCommand($, wanted) {
  const now = difficultyOf(S.difficulty)
  if (!wanted) return { text: now.name + ': ' + t(now.about) + t(' /pokemon difficulty pallet or indigo picks one.') }
  const key = Object.keys(DIFFICULTIES).find((k) => k === wanted || DIFFICULTIES[k].name.toLowerCase() === wanted)
  if (!key) return { text: t('Pick pallet or indigo, like /pokemon difficulty indigo.') }
  S.difficulty = key
  await $.store.set(DIFFICULTY_KEY, key)
  panesChanged()
  return { text: t('{name} it is. ', { name: DIFFICULTIES[key].name }) + t(DIFFICULTIES[key].about) }
}

// Riding the Bicycle, once earned: on, wild mons come every 15 to 30 minutes of work, off,
// every 20 to 40 as before it came
async function bicycleCommand($, on) {
  if (S.cozy) return cozyAside('The Bicycle', 'is')
  if (!KEY_ITEMS.bicycle.earned()) return { text: t('The Bicycle comes {when}.', { when: t(KEY_ITEMS.bicycle.when) }) }
  S.bikeOn = on
  await $.store.set(BICYCLE_KEY, on)
  panesChanged()
  return { text: t(on ? 'You ride the Bicycle: wild mons come every 15 to 30 minutes of work.' : 'The Bicycle is put away: wild mons come every 20 to 40 minutes of work.') }
}

// /pokemon toasts all|important: every toast, or only the important ones, a catch, a level,
// an evolution, a badge, the story's
async function toastsCommand($, important) {
  S.toastsImportant = important
  await $.store.set(TOASTS_KEY, important ? 'important' : 'all')
  panesChanged()
  return { text: t(important ? 'Only the important toasts show now: a catch, a level, an evolution, a badge, the story. The journal keeps the rest.' : 'Every toast shows again.') }
}

// /pokemon language en|pl: the language the mod speaks, saved for every session
async function languageCommand($, typed) {
  if (!Object.hasOwn(LANGUAGES, typed)) return { text: t('The mod speaks {language}. /pokemon language en or pl changes it.', { language: LANGUAGES[S.language] }) }
  S.language = typed
  await $.store.set(LANGUAGE_KEY, typed)
  await retitleTabs($)
  await registerCommand($)
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: t(typed === 'pl' ? 'The mod speaks Polish now.' : 'The mod speaks English now.') }
}

// /pokemon focus 30|60|120|off: no wild mons, rival, or Team Rocket, and only the important
// toasts, for that many minutes, in every session; off ends it now
async function focusCommand($, typed) {
  const wasOn = focusOn()
  const minutes = Number(typed)
  if (typed !== 'off' && !FOCUS_MINUTES.includes(minutes)) return { text: t('Focus for {minutes} minutes, like /pokemon focus 60, or /pokemon focus off.', { minutes: orList(FOCUS_MINUTES) }) }
  const now = await $.clock.now()
  const focus = typed === 'off' ? { until: 0, minutes: S.focusMinutes } : { until: now + minutes * 60 * 1000, minutes }
  S.focusUntil = focus.until
  S.focusMinutes = focus.minutes
  await $.store.set(FOCUS_KEY, focus)
  // Told as focus begins, not as one already running is stretched
  if (typed !== 'off' && !wasOn) await oakExplains($, 'focus').catch((err) => logOnce($, err))
  panesChanged()
  return { text: typed === 'off' ? t('Focus is off: wild mons come again, and the toasts as you set them.') : t('🎧 Focus for {minutes} minutes: no wild mons, and only the important toasts. Your mon still grows with your work.', { minutes }) }
}

// A mon's nickname set or taken away, read fresh and saved: /pokemon nickname's for the mon on
// show, a Box card's field's for its mon
export async function nicknameMon($, mon, wanted) {
  const had = Boolean(S.stats[mon])
  await freshen($, [mon])
  // Gone from the box meanwhile, as another session released, traded, or evolved it
  if (had && !S.stats[mon]) return { text: t("{name} isn't in your box.", { name: displayName(mon) }) }
  const result = nicknameCommand(wanted, mon)
  await saveRecords($, [mon])
  $.ui.invalidate('ui.render')
  return result
}

// /pokemon release <mon>: out of the box, its record as it was in the bin for a week, unless
// the bin holds a further grown one of its kind
// backedUp, the save was backed up already, as uncatch does once for all it releases
async function releaseMon($, wanted, backedUp = false) {
  // A leader's, a rival's, or Team Rocket's battle under way, not a wild's
  if (wanted === S.mon && S.wild?.trainer && S.wild.phase !== 'fleeing') return { text: t('Not now, {name} is in the middle of a battle.', { name: nameOf(S.mon) }) }
  // One away at Professor Oak's Lab is released once it's back, so his study never names it
  if (MONS.includes(wanted) && isAway(wanted)) return { text: t("{name} is at Professor Oak's Lab today. Wait till it is back.", { name: nameOf(wanted) }) }
  if (MONS.includes(wanted)) {
    if (!backedUp) await backUp($).catch((err) => logOnce($, err))
    await freshen($, [wanted])
  }
  // A guest is in no box to release, and none of it goes in the bin
  if (isGuest(wanted)) return releaseCommand(wanted)
  // The shown mon starts over, so a foe it faced leaves
  if (wanted === S.mon && S.stats[wanted] && S.wild) fleeWild($)
  // The record as it was goes in the bin, to bring back within days, its meters parked
  // One that ran away isn't binned: releasing it only frees its place
  const binnable = MONS.includes(wanted) && S.stats[wanted] && !isDead(wanted) && !hasRunAway(wanted)
  if (binnable) park(wanted)
  // An Everstone it held, and the item a trade evolution it's owed took, go back in the Bag, so
  // the record binned holds neither, nor that evolution
  const releasing = (MONS.includes(wanted) && S.stats[wanted]) || {}
  const held = heldItems(releasing)
  const { everstone, evolveHeld, ...rest } = releasing
  const { evolveOwed, ...unowed } = rest
  const record = evolveHeld ? unowed : rest
  const kept = binnable ? record : null
  const result = releaseCommand(wanted)
  // A mon's record only: a word that is no mon has none to put back
  const left = MONS.includes(wanted) ? S.stats[wanted] : undefined
  if (!left) await putBack($, held)
  // In the bin before it leaves the box
  const binned = kept ? await binRelease($, wanted, kept) : false
  // Kept on the card whether the bin took it or not: it has left the box either way
  if (kept) await keepSake($, wanted, kept).catch((err) => logOnce($, err))
  // As releaseCommand left it, whatever a fresh read meanwhile brought back
  if (left) S.stats[wanted] = left
  else if (MONS.includes(wanted)) delete S.stats[wanted]
  if (MONS.includes(wanted)) await saveRecords($, [wanted])
  if (MONS.includes(wanted) && !S.stats[wanted]) await leaveTeams($, wanted)
  $.ui.invalidate('ui.render')
  if (binned && !S.cozy) return { text: result.text + t(bySurface(" The Box's Released lately brings it back within a week.", ' /pokemon release undo {mon} brings it back within a week.'), { mon: wanted }) }
  // The bin keeps the further grown of a kind, so this one is gone for good
  if (kept && !binned) return { text: result.text + t(' The bin keeps your further grown {name} from before, so this one is gone for good.', { name: displayName(wanted) }) }
  return result
}

// A mon gone from the box leaves the buddies, the party's picks, and the agents it came out for
async function leaveTeams($, name) {
  if (buddyNamed(name)) await removeBuddies($, [name])
  await keptMoved($, name)
  if (S.partyPicks?.includes(name)) {
    S.partyPicks = S.partyPicks.filter((pick) => pick !== name)
    await $.store.set(PARTY_PICKS_KEY, S.partyPicks)
  }
  const agents = Object.entries(S.partyAgents).filter(([, mon]) => mon === name)
  if (agents.length > 0) {
    for (const [type] of agents) delete S.partyAgents[type]
    await $.store.set(PARTY_AGENTS_KEY, S.partyAgents)
  }
}

// Debug: mons out of the box, each to the release bin as /pokemon release puts it, and the
// Pokédex forgetting they were caught, seen only, as for mons caught before a rule said they
// couldn't be
async function uncatchCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const names = typed.toLowerCase().split(/[\s,]+/).filter(Boolean)
  if (names.length === 0) return { text: 'Name the mons, like /pokemon uncatch rapidash omastar.' }
  // Once, before any of it, so the save as it stood can be brought back
  await backUp($).catch((err) => logOnce($, err))
  const lines = []
  for (const name of names) {
    if (!MONS.includes(name)) {
      lines.push('No mon "' + name + '".')
      continue
    }
    const released = S.stats[name] ? (await releaseMon($, name, true)).text : displayName(name) + ' is not in your box.'
    // One kept back, as in a battle or away at the Lab, stays caught
    const forgot = !S.stats[name] && (await forgetCaught($, dexKey(name)))
    lines.push(released + (forgot ? ' The Pokédex has it as seen now.' : ''))
  }
  return { text: lines.join('\n') }
}

// /pokemon oak: Professor Oak's notes, the newest NOTES_SHOWN of them, newest first, each with
// when he told it
const NOTES_SHOWN = 10
// /pokemon lab: on the desktop the Lab's tab opened, and his tip, rating, and research desk said;
// Cozy mode, which sets the Lab aside, answering for it in COZY_ASIDE
async function labCommand($) {
  if (S.bandSurface === 'desktop') await openLabPane($, true)
  return { text: labText(await labData($)) }
}

// /pokemon diary: on the desktop the mon's diary's tab opened at the newest page, and that page said
async function diaryCommand($) {
  S.diaryPage = 0
  S.diaryKept = false
  if (S.bandSurface === 'desktop') await openDiaryPane($, true)
  return { text: diaryText(diaryOf(await $.store.get(DIARY_KEY))) }
}

// /pokemon rumours: on the desktop Lenny's notebook's tab opened, and his rumours said
async function rumoursCommand($) {
  if (S.bandSurface === 'desktop') await openRumoursPane($, true)
  return { text: rumoursText(rumoursOf(await $.store.get(RUMOURS_KEY))) }
}

// /pokemon room: on the desktop your room's tab opened, and its decorations and TV said
async function roomCommand($) {
  if (S.bandSurface === 'desktop') await openRoomPane($, true)
  // A look at your room by day finds Mom's sandwich of the night eaten
  const eaten = await eatSandwich($)
  return { text: [eaten, roomText(await roomData($))].filter(Boolean).join('\n') }
}

async function oakNotesCommand($) {
  const notes = oakNotesOf(await $.store.get(OAK_NOTES_KEY)).toReversed()
  if (notes.length === 0) return { text: t(bySurface('Professor Oak has told you nothing yet. His news comes under the scene as you play.', 'Professor Oak has told you nothing yet. His news comes in a toast as you play, and waits here for you.')) }
  const when = (at) => dayKey(at).slice(5) + ' ' + new Date(at).toTimeString().slice(0, 5)
  const older = notes.length > NOTES_SHOWN ? [t(S.cozy ? '…and {n} older.' : bySurface("…and {n} older, in Professor Oak's Lab.", '…and {n} older.'), { n: notes.length - NOTES_SHOWN })] : []
  return { text: [t("Professor Oak's notes, newest first:"), ...notes.slice(0, NOTES_SHOWN).map((n) => '  ' + when(n.at) + '  ' + noteWords(n)), ...older].join('\n') }
}
