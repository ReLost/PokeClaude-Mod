import { callBuddy } from './buddy.js'
import { settleResearch } from './play/researching.js'
import { backUp, backUpForVersion, dropOldVersions, moveOldBackups, SESSION_GAP_MS } from './backups.js'
import { inkFor } from './band.js'
import { clearAlert, raiseAlert } from './bubble.js'
import { LONGEST_TURN_MS, SHELL_TOOLS, TICK_MS } from './constants.js'
import { crewThinking, crewToolEnds, crewToolStarts } from './crew.js'
import { feed, flinch, pet, step } from './motion.js'
import { applyImageMode, drawsImages } from './paint.js'
import { joinParty } from './party.js'
import { keepJourneyStart, keepMetDates } from './play/anniversary.js'
import { keepArchive } from './play/archiving.js'
import { welcomeBack } from './play/awayback.js'
import { someoneRemembers } from './play/remembering.js'
import { resumeBattle } from './play/gyms.js'
import { S } from './state.js'
import { markActive } from './status.js'
import { projectOf } from './stories.js'
import { endAgent, partyList } from './team.js'
import { chargedWild, wildTurnsOf } from './wild.js'
import { clearSky, failedCall, isDownpour, isRaining, isSnowing, testsFailed, testsPassed } from './weather.js'
import { heatUp, rainBegan } from './play/birds.js'
import { oakExplains } from './play/lore.js'
import { logOnce } from './play/errors.js'
import { callTrainerWalk } from './play/trainerwalking.js'
import { weeklyCall } from './play/oakreports.js'
import { trialTurn } from './play/orange.js'
import { islandTurn } from './play/islandlife.js'
import { sketchTurn } from './play/sketching.js'
import { ringIn } from './play/calling.js'
import { assignmentTurn, incubatorTurn, specimenTurn } from './play/labwork.js'
import { digTurn } from './play/ruinsdig.js'
import { readersTurn } from './play/ruinswork.js'
import { centerTurn } from './play/centerwork.js'
import { dojoTurn } from './play/dojowork.js'
import { iceCreamApart, iceTurn } from './play/icework.js'
import { couriersTurn } from './play/courierwork.js'
import { cueSky } from './play/ruinsnotes.js'
import { weeklyLetter } from './play/letters.js'
import { monthlyMixup, rumourSlips } from './play/mixups.js'
import { weeklyQuiz } from './play/quiz.js'
import { weeklyTypeQuiz } from './play/typequiz.js'
import { weeklyLoreQuiz } from './play/lorequiz.js'
import { dawnTurn } from './play/dawn.js'
import { calledGone, riddleToRead, weeklyAlph } from './play/alph.js'
import { legendFan } from './play/legendfan.js'
import { lostLetter } from './play/lostletter.js'
import { grandparentsVisit } from './play/grandparents.js'
import { celebiTurn, viewMemoryAnew } from './play/celebi.js'
import { capsuleTurn } from './play/capsule.js'
import { seeShownSettings } from './play/settings.js'
import { leavePane, openPane, openReviewBehind, panesChanged, registerCommand, sayBandWaits, tabChangedAlone, tabsChanged, drawTabs } from './play/panes.js'
import { drop } from './play/asks.js'
import { countUp, forgetOldKeys, keepBalls } from './play/saving.js'
import { journalSettled, seedJournal, tally, tallyAll, tallyGathered, tallyLater } from './play/journaling.js'
import { carryRuns, keepRuns } from './play/callruns.js'
import { loadedWithin, saveLoaded, untilLoaded } from './play/loaded.js'
import { announceEvent, LONG_THOUGHT_MS, maybeSpawn, noteFile, noteTool } from './play/spawning.js'
import { bugAfter, wildGotAway } from './play/battling.js'
import { announceUnlocks, countTools, crewXp, gainXp, settleOwed, teachMoves } from './play/growth.js'
import { eggStep, eggTurn, saveEggSteps } from './play/hatching.js'
import { nameTrainer } from './play/onboarding.js'
import { loadPartyPicks, loadSave, settleShown, themeInk } from './play/loading.js'
import { beat, catchUpBeat, joinCrewFor, unmarkSession } from './play/sessions.js'
import { checkNeglect } from './play/health.js'
import { syncBuddies } from './play/buddying.js'
import { tendGarden, waterGarden } from './play/garden.js'
import { newsForDesktop, newsInTerminal, newsOnDesktop } from './play/news.js'
import { knowUpdates } from './play/updates.js'
import { oakAloud } from './play/guide.js'
import { rollMissingLook } from './play/looking.js'
import { inTerminal, readSurfaces, seenOn } from './surface.js'
import { checkTrainer } from './play/trainerlevel.js'
import { pokemonCommand } from './play/pokemon.js'
import { clientFaulted, retryClients, pressButton, isField, sendField } from './play/buttons.js'
import { cutBush, pickUp } from './play/bag.js'
import { dropEvolution } from './play/evolving.js'
import { registerTabs } from './play/tabs.js'
import { pointAtRanchButton, RANCH_TIP, registerRanch } from './play/ranch.js'
import { registerRumours } from './play/rumourpane.js'
import { registerDiary } from './play/diarypane.js'
import { nightTurn, pointAtRoomTip, ROOM_TIP } from './play/roompane.js'
import { steps, tick } from './play/ticking.js'
import { sawYou, yourPrompt } from './play/awaycatch.js'
import { markWorked } from './play/streak.js'
import { questEvent } from './play/quests.js'
import { stepRoute } from './play/routing.js'
import { apricornTurn, kurtForged, readApricorns } from './play/apricorns.js'
import { forgeTurn, forgeUndone } from './play/forgework.js'
import { journeyRegion, placeKey, realPlaceIndex, visitKey } from './routes.js'
import { castLine } from './fishing.js'
import { reelIn } from './play/fishing.js'
import { errandEvent } from './play/errands.js'
import { flushToasts } from './play/toasts.js'
import { noteAgentType } from './play/teams.js'
import { registerScreen } from './play/screen.js'
import { FRIENDS_PANE_ID, JOURNAL_PANE_ID, PANE_ID, SETTINGS_PANE_ID } from './play/paneids.js'
import { PANE_KEY, TURNS_TOTAL_KEY } from './storekeys.js'

// One pixel Pokémon lives in a strip at the right of the band above the prompt.
// While Claude works it paces, with a thought bubble while Claude thinks. It
// hops when a turn ends, then wanders while idle (or stays at the right edge,
// after /pokemon wander) and falls asleep after five quiet minutes.
// /pokemon pet makes pixel hearts float up, and /pokemon feed drops a random pixel
// berry for it to walk over and eat. Food and happiness drain over time, slower while Claude Code is closed,
// shown as ●●●○○ and ♥♥♥♡♡ at the right edge, so it needs both now and then.
// /pokemon emoji swaps the meters' icons for 🍓 and 💗.
// /pokemon sleep tucks it in, so both meters drain slower until Claude starts working.
// /pokemon attack plays one of its moves, with the animations in attacks.js.
// While a tool runs, the bubble shows it, with a TM disc for a skill from any agent, and
// when Claude waits on you the mon stops and shows a "!". Each running subagent is a Poké Ball along the left of the strip,
// and while the band has room a mon from your box steps out of it and works beside yours, as in crew.js.
// A main-loop tool call that fails makes it flinch, with a sweat drop by its head.
// Answered turns earn XP, and the mon evolves at the levels from the games.
// Now and then a wild mon walks in from the left, and the strip widens to fit both.
// Each open session shows its own mon, starting with the one last picked anywhere. XP,
// meters, nickname, and sleep belong to the mon, so sessions showing the same mon share them.
// Left with empty meters for hours it faints until /pokemon revive heals it, and left fainted it runs away.
// With /pokemon nuzlocke on, a mon that faints is gone for good.
// The mon, hearts, berries, bubbles, balls, and Zs are pixels in one Raster, two per cell.
// The desktop app has no Raster, so there the same pixels are one Svg.
//
// This file hooks the events. What they set going is in play/, a module a part, each
// function there handed $; the modules beside this file are the parts that need no $,
// all sharing the band's state through S in state.js. Past this file the engine follows $
// only into a function declaration, never an arrow function, so play/ declares each one
// that takes $, and a Client's module path there starts with ../.

// How long the TM disc stays up after a skill is typed as /name
const DISC_TICKS = 60

// The turn.step chunks that start or end a subagent's thinking
const THOUGHT_KINDS = new Set(['thinking', 'text', 'tool', 'stop'])
// Tools that ask you something
const QUESTION_TOOLS = ['AskUserQuestion', 'ExitPlanMode']
// A minute after a turn with no word from you, the "!" shows for two
const IDLE_WAIT_MS = 60 * 1000
// What core tells the model when you turn a call down at its dialog or interrupt it.
// Nothing else marks a refusal there, so the wording is the one sign.
const REFUSED = /The user doesn't want to (proceed with this tool use|take this action)|\[Request interrupted by user/

// A terminal's session settled: by now the desktop app would have joined it, so in a terminal
// with none there, a save with no look rolls one, as a terminal has no creator, and Professor
// Oak's news waiting and What's new speak up in toasts. A session no terminal draws, as a -p run
// or the desktop app's before it joins, does none of it.
const TERMINAL_SETTLE_MS = 30 * 1000
async function settleTerminal($) {
  await readSurfaces($)
  S.terminalSettled = true
  if (!inTerminal()) return
  await rollMissingLook($)
  await oakAloud($)
  await newsInTerminal($)
}

// Hold the disc when a command that ran is a skill, by its source in the command list
async function markSkillCommand($, command) {
  const found = (await $.command.list()).find((c) => c.name === command)
  if (found && found.source !== 'builtin') S.discUntil = S.tick + DISC_TICKS
}

// A shell command that runs a test suite, by the runner it calls
const TEST_RUN =
  /\b(?:(?:npm|pnpm|yarn|bun|deno|cargo|go|dotnet|mvn|gradle|gradlew|make|mix|swift|flutter|claude\s+plugin)\s+(?:run\s+)?test|pytest|jest|vitest|mocha|rspec|phpunit|ctest|unittest|tox|Invoke-Pester)\b/i
// A runner's summary counting failures, like "2 failed", "1 failing", " 3 fail", or "Failed: 1".
// A command piped on, as through tail, works even when its tests don't, so the output tells.
const TESTS_FAILED = /\b[1-9]\d*\s+(?:fail|failed|failing|failures?|errors?)\b|\bfail(?:ed|ures?)?:\s*[1-9]/i
const CHEER_TICKS = 2000 / TICK_MS
// A shell command that lands work in git: a commit or a push. A conflict fails its command,
// so the mon flinches at it as at any failed call.
const GIT_LANDS = /\bgit\s+(?:-C\s+\S+\s+)?(?:commit|push)\b/i

// A run of failed calls has the mon's bubble hold a warm heart a while, a word of comfort; the
// first call that works after one, it hops with the check mark, glad with you
const COMFORT_AFTER = 3
const COMFORT_TICKS = 20000 / TICK_MS
// The while without a turn after which a buddy comes over to greet you
const GREET_AFTER_MS = 30 * 60 * 1000
function comfortOrCheer(failed) {
  if (failed) {
    S.failStreak += 1
    if (S.failStreak >= COMFORT_AFTER) S.comfortUntil = S.tick + COMFORT_TICKS
    if (S.failStreak === COMFORT_AFTER) callBuddy('comfort')
    return
  }
  if (S.failStreak >= COMFORT_AFTER) {
    S.comfortUntil = 0
    S.cheerUntil = S.tick + CHEER_TICKS
    S.hopStart = S.tick
  }
  S.failStreak = 0
}

// A test run that passes, and a commit or a push that works, make the mon hop with a check
// mark in its bubble, and have the Unown letters spell test or commit next over the Ruins of
// Alph; tests passing clear the sky too, and call a buddy over to cheer. Tests
// that fail have the mon's bubble hold a warm heart a while, and a buddy come to comfort it.
function cheerWork($, tool, command, result, failed) {
  if (!SHELL_TOOLS.includes(tool)) return
  const tests = TEST_RUN.test(String(command ?? ''))
  if (!tests && !GIT_LANDS.test(String(command ?? ''))) return
  const output = [result?.text, result?.result?.stdout, result?.result?.stderr].filter((t) => typeof t === 'string').join('\n')
  if (tests && (failed || TESTS_FAILED.test(output))) {
    testsFailed()
    S.comfortUntil = S.tick + COMFORT_TICKS
    callBuddy('comfort')
    return
  }
  if (failed) return
  S.cheerUntil = S.tick + CHEER_TICKS
  cueSky(tests ? 'test' : 'commit')
  if (tests) {
    S.comfortUntil = 0
    clearSky()
    if (testsPassed()) heatWave($).catch((err) => logOnce($, err))
    callBuddy('cheer')
  }
  S.hopStart = S.tick
  markActive()
}

// A heat wave begun, as one a day has it, told by Professor Oak the first time
async function heatWave($) {
  if (await heatUp($)) await oakExplains($, 'heat')
}

// What a main turn earns is saved after the turn is handed back, so its end waits on none
// of it, one turn's at a time so two turns' writes never interleave
let settling = Promise.resolve()

// The Egg's steps, and for an answered turn, calls being the tools it called: XP, the Egg's
// turn, the year's tallies, the streak, quests, TMs, and unlocks
// The tool calls a main turn's end counts: all since the last answer, if it answered and
// a partner is chosen, else none, until a partner is chosen the game waiting
function answeredCalls(e) {
  const answered = e.reason === 'answer' && !S.choosing
  const calls = answered ? S.toolCounts : null
  if (answered) S.toolCounts = {}
  return calls
}

// A tool call is noted, and may call a wild mon, once the save is loaded; neither holds the
// call up
async function noteToolWhenLoaded($, name, e) {
  await untilLoaded()
  await noteTool($, name, e)
  if (!S.choosing) await maybeSpawn($)
}

// What any turn cost, answered or not: the tokens the API reported, the model that answered,
// and the effort it was asked for, kept by model as 'model effort'. A turn you stopped spent its
// tokens as surely as one that answered.
function costOf(e, effort) {
  const used = e.usage ?? null
  return [
    ...(used
      ? [
          ['tokensIn', null, Number(used.input_tokens) || 0],
          ['tokensOut', null, Number(used.output_tokens) || 0],
          ['tokensCache', null, Number(used.cache_read_input_tokens) || 0],
          ['tokensCacheWrite', null, Number(used.cache_creation_input_tokens) || 0],
          ...(typeof used.model === 'string' ? [['models', used.model, 1]] : []),
          ...(typeof used.model === 'string' && effort ? [['efforts', used.model + ' ' + effort, 1]] : []),
        ]
      : []),
  ]
}

async function settleTurn($, e, calls, { failed, tests, effort }) {
  await saveEggSteps($).catch((err) => logOnce($, err))
  // How it ended: answered, stopped by you, refused, or dead on an API error. Counted beside
  // the rest rather than inside the answered branch, as three of the four never reach it.
  // The work it counts, the helpers', the year's, and a clean stretch's, an hour at most, as a
  // prompt left open overnight
  const workMs = Math.min(e.durationMs ?? 0, LONGEST_TURN_MS)
  if (!S.choosing) {
    tallyLater($, 'ends', String(e.reason ?? 'answer'), 1)
    for (const [field, name, count] of costOf(e, effort)) tallyLater($, field, name, count)
    await keepRuns($, workMs, failed).catch((err) => logOnce($, err))
  }
  // A turn not answered settles nothing: its test runs wait, as its calls do, for the next
  if (!calls) {
    S.turnTests += tests
    return
  }
  const together = (await gainXp($, e.durationMs ?? 0).catch((err) => logOnce($, err))) ?? []
  // The turn, its time, its project, and the tools it called, for the year in review, each mon's
  // time with you, for the week's, and the mon on show, for its diary
  const tools = Object.entries(calls).map(([tool, n]) => ['tools', tool, n])
  const project = projectOf(S.cwd)
  const spent = together.map((name) => ['together', name, workMs])
  const place = realPlaceIndex() >= 0 ? [['places', placeKey(journeyRegion(), realPlaceIndex()), 1]] : []
  // Where the day is spent, on a trip its place, as the mon's diary tells it
  const at = visitKey() === null ? [] : [['moments', 'at:' + visitKey(), 1]]
  // The hour it was answered in, two digits so the hours sort as they come, and the day of the
  // week, by its number from Sunday, as the Date has it
  const answeredAt = new Date(await $.clock.now())
  const hour = [['hours', String(answeredAt.getHours()).padStart(2, '0'), 1], ['weekdays', String(answeredAt.getDay()), 1]]
  await tallyAll($, [['turns', null, 1], ['workMs', null, workMs], ['moments', 'lead:' + S.mon, 1], ...(project ? [['projects', project, 1]] : []), ...tools, ...spent, ...place, ...at, ...hour])
  await stepRoute($).catch((err) => logOnce($, err))
  // The day's island known, a step of its trial's first part, Cissy's targets or Danny's climb
  await trialTurn($).catch((err) => logOnce($, err))
  // What else the island has: the grove's Snorlax, the festival, a shell
  await islandTurn($).catch((err) => logOnce($, err))
  // Tracey's sketch of the day, once he's at Oak's lab
  await sketchTurn($).catch((err) => logOnce($, err))
  // The day's place known, its Apricorn tree picked, and Kurt's ball of the day before given
  await apricornTurn($).catch((err) => logOnce($, err))
  S.turnsTotal = (await countUp($, TURNS_TOTAL_KEY).catch((err) => logOnce($, err))) ?? null
  // The save's count just now, the truck's too
  if (S.turnsTotal !== null) S.truckTurns = S.turnsTotal
  await countTools($, calls, tests).catch((err) => logOnce($, err))
  // The turn counted, a level it reaches opens first, so its Egg comes before the turn's own
  await checkTrainer($).catch((err) => logOnce($, err))
  await weeklyCall($).catch((err) => logOnce($, err))
  // Elm's riddle or puzzle of the week set before the phone rings, so his call can ask it now
  await weeklyAlph($).catch((err) => logOnce($, err))
  await ringIn($).catch((err) => logOnce($, err))
  await assignmentTurn($).catch((err) => logOnce($, err))
  await specimenTurn($).catch((err) => logOnce($, err))
  await incubatorTurn($, workMs).catch((err) => logOnce($, err))
  await digTurn($, workMs).catch((err) => logOnce($, err))
  await readersTurn($, workMs, riddleToRead).catch((err) => logOnce($, err))
  await couriersTurn($, workMs).catch((err) => logOnce($, err))
  await centerTurn($, workMs).catch((err) => logOnce($, err))
  await dojoTurn($, workMs).catch((err) => logOnce($, err))
  await iceCreamApart($).catch((err) => logOnce($, err))
  await iceTurn($, workMs).catch((err) => logOnce($, err))
  // The balls of the party and the mon on show kept for good, as one may join it as it levels in
  // auto mode, from 1.4.8: the party read again first, as another session may have picked it
  await loadPartyPicks($)
    .then(() => keepBalls($, [S.mon, ...partyList()]))
    .catch((err) => logOnce($, err))
  // Kurt's forge after the Apricorns of the turn, so its second ball is of those held now
  const forged = await forgeTurn($, workMs).catch((err) => logOnce($, err))
  // A ball that went wrong as it was told counts as made, so one given is never made twice
  if (forged && !(await kurtForged($, forged).catch((err) => (logOnce($, err), true)))) await forgeUndone($, forged).catch((err) => logOnce($, err))
  await weeklyLetter($).catch((err) => logOnce($, err))
  await monthlyMixup($).catch((err) => logOnce($, err))
  await rumourSlips($).catch((err) => logOnce($, err))
  await weeklyQuiz($).catch((err) => logOnce($, err))
  await weeklyTypeQuiz($).catch((err) => logOnce($, err))
  await weeklyLoreQuiz($).catch((err) => logOnce($, err))
  await nightTurn($).catch((err) => logOnce($, err))
  await dawnTurn($).catch((err) => logOnce($, err))
  await legendFan($).catch((err) => logOnce($, err))
  await lostLetter($).catch((err) => logOnce($, err))
  await grandparentsVisit($).catch((err) => logOnce($, err))
  await capsuleTurn($).catch((err) => logOnce($, err))
  await celebiTurn($).catch((err) => logOnce($, err))
  await someoneRemembers($).catch((err) => logOnce($, err))
  await eggTurn($).catch((err) => logOnce($, err))
  await markWorked($, await $.clock.now()).catch((err) => logOnce($, err))
  await questEvent($, 'turn', failed ? 'failed' : null)
  await errandEvent($, 'turn', workMs)
  await pickUp($, Number(S.turnsTotal) || 0).catch((err) => logOnce($, err))
  await cutBush($).catch((err) => logOnce($, err))
  await teachMoves($, calls).catch((err) => logOnce($, err))
  await announceUnlocks($).catch((err) => logOnce($, err))
}

export function register(on) {
  on('session.start', async ($, e, next) => {
    S.sessionToken = Math.random().toString(36).slice(2)
    S.cwd = e.cwd ?? null
    seenOn(e.surface)
    await readSurfaces($)
    // A command turned away leaves the mon going all the same, the pane's buttons doing its work
    await registerCommand($).catch((err) => logOnce($, err))
    // Backups kept under the mod's earlier ids join the ones kept now, before the next is made
    await moveOldBackups($).catch((err) => logOnce($, err))
    await backUp($, { gapMs: SESSION_GAP_MS }).catch((err) => logOnce($, err))
    await backUpForVersion($).catch((err) => logOnce($, err))
    // The oldest of those kept before each version go, beside the save loading
    dropOldVersions($).catch((err) => logOnce($, err))
    // Known before the save loads, as Oak's news of a new version is kept only while it is newer
    await knowUpdates($).catch((err) => logOnce($, err))
    await loadSave($)
    // Registered before the save was read, in English; again in the language it picks
    if (S.language !== 'en') await registerCommand($).catch((err) => logOnce($, err))
    await keepMetDates($).catch((err) => logOnce($, err))
    await keepJourneyStart($).catch((err) => logOnce($, err))
    await viewMemoryAnew($).catch((err) => logOnce($, err))
    await keepArchive($).catch((err) => logOnce($, err))
    await welcomeBack($).catch((err) => logOnce($, err))
    await seedJournal($).catch((err) => logOnce($, err))
    announceEvent($).catch((err) => logOnce($, err))
    forgetOldKeys($).catch((err) => logOnce($, err))
    iceCreamApart($).catch((err) => logOnce($, err))
    S.paneShown = false
    // What's new opens after the mon's pane, so it's the tab in front
    if (S.paneOn) {
      openPane($)
        .then(async () => (await $.session.surfaces()).includes('desktop') && openReviewBehind($))
        .then(() => newsOnDesktop($))
        .catch((err) => logOnce($, err))
    } else {
      sayBandWaits($).catch((err) => logOnce($, err))
      newsOnDesktop($).catch((err) => logOnce($, err))
    }
    S.nowMs = await $.clock.now()
    S.firstShown.set(S.mon, S.nowMs)
    await syncBuddies($).catch((err) => logOnce($, err))
    S.ink = await themeInk($)
    // A refused env read leaves the band as it is on any other terminal
    const unread = () => undefined
    S.knownImages = drawsImages({
      program: await $.env.get('TERM_PROGRAM').catch(unread),
      version: await $.env.get('TERM_PROGRAM_VERSION').catch(unread),
      term: await $.env.get('TERM').catch(unread),
      kittyWindow: await $.env.get('KITTY_WINDOW_ID').catch(unread),
    })
    applyImageMode()
    // The mon on show unparked before the beat's fresh reads, which would drop its parked mark
    // and leave its meters draining from when it was parked
    await settleShown($).catch((err) => logOnce($, err))
    await beat($).catch((err) => logOnce($, err))
    await checkNeglect($).catch((err) => logOnce($, err))
    // Only now, the mon on show unparked and the meters caught up, does what waited go on,
    // and the pane, which drew nothing until now, draws
    saveLoaded()
    // A trainer battle a restart broke off goes on
    await resumeBattle($).catch((err) => logOnce($, err))
    // Tabs drawn before the save came in, the Bag's rod from the badges among them, draw anew
    panesChanged()
    $.ui.invalidate('ui.render')
    // What the start brought, a birthday and its present, out as one
    flushToasts($)
    $.clock.every(TICK_MS, () => tick($))
    $.clock.after(TERMINAL_SETTLE_MS, () => settleTerminal($).catch((err) => logOnce($, err)))
    return next(e)
  })

  // Follow the theme, so the bubble and the Zs stay visible on its background
  on('config.set', { key: 'theme' }, async ($, e, next) => {
    const result = await next(e)
    if (result?.value !== undefined) {
      S.ink = inkFor(result.value)
      panesChanged()
      $.ui.invalidate('ui.render')
    }
    return result
  })

  on('command.run', { command: 'pokemon' }, async ($, e) => {
    if (yourPrompt(e)) sawYou($)
    const reply = await pokemonCommand($, e)
    // What it changed, the tabs show once it's done
    panesChanged()
    flushToasts($)
    return reply
  })

  // Typing or sending a prompt wakes the mon up and answers its "!"
  on('prompt.edit', async ($, e, next) => {
    markActive()
    sawYou($)
    clearAlert()
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    markActive()
    // Sent by you, at the keys, from the desktop app, or over Remote Control, not a
    // notification's, another session's, or the desktop app's own
    if (yourPrompt(e)) sawYou($)
    clearAlert()
    return next(e)
  })

  // Read what the turn is doing from the spinner, and draw the spinner as usual
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const thinking = e.props.mode === 'thinking'
    if (thinking && !S.thinking) S.thinkingSince = S.tick
    if (!thinking && S.thinking && S.tick - S.thinkingSince >= LONG_THOUGHT_MS / TICK_MS) {
      S.longThoughtDue = true
      S.longThoughtMs = (S.tick - S.thinkingSince) * TICK_MS
    }
    S.thinking = thinking
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    S.turnRunning = true
    // Back after a long while without a turn, a buddy comes over to greet you, by the clock as it
    // reads now, the computer maybe just woken
    await catchUpBeat($).catch((err) => logOnce($, err))
    S.nowMs = await $.clock.now()
    if (S.lastTurnAt !== null && S.nowMs - S.lastTurnAt >= GREET_AFTER_MS) callBuddy('greet')
    S.lastTurnAt = S.nowMs
    // The trainer's walk is called beside the turn, never holding it up
    callTrainerWalk($).catch((err) => logOnce($, err))
    // A turn that goes on with no prompt typed keeps the last one
    if (e.text) S.lastPrompt = e.text
    return next(e)
  })

  // The main agent's turn ending answers any "!" and starts the idle minute. The mon
  // hops unless the turn was interrupted, and earns XP when it answered. A subagent's
  // turn ending earns its party mon XP, sends it back, and pops its Poké Ball.
  on('turn.complete', async ($, e, next) => {
    S.thinking = false
    if (!e.agentId) S.lastTurnAt = S.nowMs
    markActive()
    if (e.agentId) crewXp($, e.agentId, e.durationMs ?? 0).catch((err) => logOnce($, err))
    if (e.agentId) endAgent(e.agentId)
    if (!e.agentId) {
      S.turnRunning = false
      clearAlert()
      retryClients()
    }
    if (!e.agentId && !e.isAborted) {
      S.hopStart = S.tick
      S.idleAlertAt = S.tick + IDLE_WAIT_MS / TICK_MS
      S.wild = chargedWild(S.wild)
    }
    // A foe left uncaught for its main turns moves on, more for one worth the catch, but not a gym's leader
    if (!e.agentId && S.wild?.phase === 'battle' && !S.wild.asleep && !S.wild.trainer && S.wild.hp > 0) {
      S.wild = { ...S.wild, turns: S.wild.turns + 1 }
      if (S.wild.turns >= wildTurnsOf(S.wild)) wildGotAway($)
    }
    if (!e.agentId) {
      // A turn ending before the save is loaded is settled once it is
      const calls = S.saveLoaded ? answeredCalls(e) : undefined
      // Whether a call failed in this turn and how many test runs it had, taken as it ends, so the
      // next turn's calls count for it alone, and the effort its first request asked
      const turn = { failed: S.turnFailed, tests: S.turnTests, effort: S.turnEffort }
      S.turnFailed = false
      S.turnTests = 0
      S.turnEffort = null
      settling = settling
        .then(untilLoaded)
        .then(() => settleTurn($, e, calls === undefined ? answeredCalls(e) : calls, turn))
        .then(() => flushToasts($))
        .catch((err) => logOnce($, err))
      S.settling = settling
    }
    return next(e)
  })

  // A session ending right after a turn, as a -p run does, saves what the turn earned
  // first, within the short time the end allows. A /clear or a resume goes on in this process,
  // its mon, its evolution, its Unown and its mark with it, so it only saves what it counted.
  on('session.end', async ($, e, next) => {
    const goesOn = e.reason === 'clear' || e.reason === 'resume'
    // A session whose save never loaded has no turn to settle, and mustn't wait on one. A turn
    // still settling is waited on for half of what the end's short bound leaves, so the saves
    // below still fit in it
    const forHalf = (waited) => {
      const left = next.budget.remainingMs
      return Number.isFinite(left) ? Promise.race([waited, $.clock.sleep(left / 2).catch(() => {})]) : waited
    }
    if (S.saveLoaded) await forHalf(settling)
    // A stone's or a trade's evolution cut short by the end gives its items back to the Bag first,
    // as no session plays it again and nothing later makes up for them
    if (S.saveLoaded && !goesOn && S.evolving?.items) await dropEvolution($)
    // What this session counted and hadn't saved yet goes in: the Egg's steps, the garden's
    // water and its helpers' work, and a pet whose hearts were still floating
    if (S.saveLoaded) {
      await saveEggSteps($).catch((err) => logOnce($, err))
      await tendGarden($, true).catch((err) => logOnce($, err))
      await settleOwed($).catch((err) => logOnce($, err))
      // Kurt's balls thrown since the last turn, spent from the save, and the garden trees'
      // waterings gathered short of a batch put in
      await (S.orchardWater > 0 ? apricornTurn($, true) : readApricorns($)).catch((err) => logOnce($, err))
      await settleResearch($, true).catch((err) => logOnce($, err))
      // The journal's lines still being written, waited on for half of what the end has left, and
      // the counts gathered for a tally a moment later that never comes, if any were
      await forHalf(journalSettled())
      await tallyGathered($)
    }
    if (goesOn) return next(e)
    // An Unown Professor Elm's line called, still on the scene, comes again in another session
    if (S.saveLoaded) await calledGone($).catch((err) => logOnce($, err))
    await unmarkSession($).catch((err) => logOnce($, err))
    return next(e)
  })

  // The band above the prompt and the mon's pane, as play/screen.js draws them
  registerScreen(on)

  // A desktop Client of the mod failed, so every one is drawn anew under fresh keys
  on('ui.fault', async ($, e, next) => {
    clientFaulted($, e.phase, e)
    return next(e)
  })

  // A desktop button pressed, posted by the Client that draws it
  on('ui.message', async ($, e, next) => {
    if (!(await loadedWithin($))) return next(e)
    if (typeof e.data?.press === 'string') {
      // What the press changed, the tabs show once it's done, or once it went wrong; a click on
      // your trainer or your partner on the card only plays a gesture or a flourish, which draws
      // the Trainer Card alone, a pet on the Ranch or a look at its barn draws its meadow alone, and
      // a press in your room, but a pet of your mon and what opens another tab, draws the room alone,
      // as a door, the Unown Report's fold, a helper for the dig at the Ruins of Alph or how they're
      // picked, the folds of its register and its ornaments, or its notebook's pages draws their tab
      S.pressesRunning += 1
      S.settingWrites += 1
      sawYou($)
      try {
        // One gone wrong is logged, so the rest of the message, a field sent with it, still goes
        await pressButton($, e.data.press).catch((err) => logOnce($, err))
      } finally {
        S.pressesRunning -= 1
        if (e.data.press !== 'card-trainer' && e.data.press !== 'room-thing:mon' && !['card-partner-', 'ranch-look-', 'ranch-pet-', 'ranch-now:', 'debug-tap-', 'room-thing', 'room-set', 'room-photo', 'room-courier-', 'party-joy-', 'gyms-dojo-', 'ranch-ice-', 'kurt-forge-', 'incubator-', 'garden-mode:', 'garden-help:', 'garden-register-', 'ruins-door:', 'ruins-report-fold', 'ruins-dig:', 'ruins-mode:', 'ruins-diggers-fold', 'ruins-diggers-sort:', 'ruins-reader-', 'ruins-ornaments-fold', 'ruins-mosaic-fold', 'ruins-notebook-', 'elm-tile-pick-', 'lab-spot:', 'gyms-pick-', 'gym-team-pick-', 'league-pick-', 'fame-pick-', 'year-pick-'].some((start) => e.data.press.startsWith(start))) panesChanged()
      }
    }
    // The pointer over the 🎧, for the pane to show its words
    if (e.data?.hover === 'focus') {
      S.focusHover = e.data.over === true
      S.tabsDirty.add('main')
    }
    // The pointer over a corner button, its words told over the corner as the 🎧's are
    if (typeof e.data?.hover === 'string' && e.data.hover.startsWith('corner-')) {
      const what = e.data.hover.slice('corner-'.length)
      S.cornerHover = e.data.over === true ? what : S.cornerHover === what ? null : S.cornerHover
      S.tabsDirty.add('main')
    }
    // The pointer over a button of the Ranch's title row, its tip told in the row under it
    if (typeof e.data?.hover === 'string' && e.data.hover.startsWith(RANCH_TIP)) pointAtRanchButton(e.data.hover.slice(RANCH_TIP.length), e.data.over === true)
    if (typeof e.data?.hover === 'string' && e.data.hover.startsWith(ROOM_TIP)) pointAtRoomTip(e.data.hover.slice(ROOM_TIP.length), e.data.over === true)
    if (typeof e.data?.trainerName === 'string') await nameTrainer($, e.data.trainerName).catch((err) => logOnce($, err))
    // The note's field typed in, the Friends tab drawn again with its count, the field left be
    if (e.data?.typing === 'giftNote' && Number.isInteger(e.data.length)) {
      S.noteTyped = e.data.length
      tabChangedAlone(FRIENDS_PANE_ID)
      drawTabs($)
    }
    // The tabs' fields, what's typed in one
    for (const [key, text] of Object.entries(e.data ?? {})) {
      if (!isField(key) || typeof text !== 'string') continue
      await sendField($, key, text).catch((err) => logOnce($, err))
      panesChanged()
    }
    // The Settings tab's search, as typed
    if (typeof e.data?.settingsFilter === 'string') {
      S.settingsFilter = e.data.settingsFilter.trim().toLowerCase()
      tabsChanged([SETTINGS_PANE_ID])
    }
    flushToasts($)
    return next(e)
  })

  registerTabs(on)
  registerRanch(on)
  registerRumours(on)
  registerDiary(on)

  // The desktop app joins the session after it starts, so the year in review and What's new
  // open then
  on('session.attach', async ($, e, next) => {
    const result = await next(e)
    seenOn(e.surface)
    // The pane and the mon as saved, so a desktop joining while the save loads isn't told of defaults
    if (e.surface === 'desktop' && (await loadedWithin($))) {
      await (S.paneOn ? openReviewBehind($) : sayBandWaits($)).catch((err) => logOnce($, err))
      await newsForDesktop($).catch((err) => logOnce($, err))
    }
    return result
  })

  // Closed by hand, the scene goes back to the band and stays there
  on('ui.close', async ($, e, next) => {
    const result = await next(e)
    if (e.id === JOURNAL_PANE_ID) S.journalOpen = false
    // The settings new in it are seen once Settings closes
    if (e.id === SETTINGS_PANE_ID) await seeShownSettings($)
    // A question asked in it, left unanswered, is not asked again when it opens
    drop(e.id)
    S.openTabs.delete(e.id)
    $.ui.invalidate('ui.render')
    if (e.id !== PANE_ID) return result
    S.paneClosed = true
    leavePane($)
    if (e.origin.kind === 'person') {
      S.paneOn = false
      await $.store.set(PANE_KEY, false)
    }
    return result
  })

  // Show the main loop's running tools in the bubble, and any agent's running skill as
  // a TM disc, and call you over while one asks you something. A call resolving also
  // settles a dialog waiting on its tool.
  // A call that errors or throws makes the mon flinch, unless you interrupted it or
  // it was refused: by the permission check, at its dialog, or by a hook beneath.
  on('tool.call', async ($, e, next) => {
    const name = String(e.tool)
    let id = null
    S.toolCalls += 1
    const skillId = name === 'Skill' ? (e.tool_use_id ?? S.toolCalls) : null
    if (skillId !== null) S.runningSkills.add(skillId)
    // A subagent's call shows in its party mon's bubble
    const crewCall = e.agentId && S.crew.some((m) => m.id === e.agentId) ? (e.tool_use_id ?? S.toolCalls) : null
    if (crewCall !== null) S.crew = crewToolStarts(S.crew, e.agentId, crewCall, name)
    if (!e.agentId) {
      const tool = name === 'Skill' && e.skill ? 'skill:' + e.skill : name
      S.toolCounts[tool] = (S.toolCounts[tool] ?? 0) + 1
      // Neither holds the call up: the spawn check and noting the tool go on beside it
      noteToolWhenLoaded($, name, e).catch((err) => logOnce($, err))
      id = e.tool_use_id ?? S.toolCalls
      S.runningTools.set(id, name)
      // A question waits on you, not on Claude's work
      if (!QUESTION_TOOLS.includes(name)) castLine()
      if (QUESTION_TOOLS.includes(name)) raiseAlert({ tool: name })
    }
    let failed = true
    let refused = false
    let result = null
    try {
      result = await next(e)
      refused = result?.isError === true && REFUSED.test(String(result.text ?? ''))
      failed = result?.isError === true && !refused
      return result
    } finally {
      S.wild = chargedWild(S.wild)
      if (skillId !== null) S.runningSkills.delete(skillId)
      if (crewCall !== null) {
        S.crew = crewToolEnds(S.crew, e.agentId, crewCall, failed && !next.signal?.aborted && S.verdicts.get(crewCall) !== 'deny', S.tick)
        S.verdicts.delete(crewCall)
      }
      if (id !== null) {
        S.runningTools.delete(id)
        // Before the save is loaded the call waits a moment for it, and counts for nothing if it doesn't come
        // What became of the call, for the save's own history. Gathered, never written on its
        // own: a busy turn makes hundreds, and the day's tally would be read and written for
        // each. A call before the save is loaded counts for nothing, as the rest of it does.
        const stopped = Boolean(next.signal?.aborted)
        const denied = S.verdicts.get(id) === 'deny'
        const loaded = await loadedWithin($)
        if (loaded) {
          const outcome = refused ? 'refused' : denied ? 'denied' : stopped ? 'stopped' : failed ? 'failed' : 'done'
          tallyLater($, 'calls', outcome, 1)
          carryRuns(outcome)
        }
        const counts = !refused && !stopped && !denied && loaded
        // What the call's end reads or saves, a bird the rain brings, Professor Oak's word, a bug,
        // the Egg's step, a bite, goes on beside its result, begun here in its order, never
        // holding the result up
        if (failed && counts) {
          flinch()
          const dry = !isRaining()
          const calm = !isDownpour()
          failedCall()
          const began = dry && isRaining()
          const pours = calm && isDownpour()
          if (began) tally($, 'rains')
          if (began || pours) steps($, () => began && !isSnowing(S.nowMs) && rainBegan($), () => began && oakExplains($, 'rain'), () => pours && oakExplains($, 'downpour'))
          questEvent($, 'failed')
          S.cleanSince = S.tick
          S.turnFailed = true
        }
        if (counts && !failed) noteFile(e)
        if (counts && !S.choosing) bugAfter($, name, failed).catch((err) => logOnce($, err))
        if (counts && !failed && !S.choosing) eggStep($).catch((err) => logOnce($, err))
        if (counts && !failed && !S.choosing) waterGarden()
        // Tests passing in the rain clear it with a rainbow
        const wet = isRaining()
        if (counts) cheerWork($, name, e.command, result, failed)
        if (counts && TEST_RUN.test(String(e.command ?? ''))) S.turnTests += 1
        if (wet && !isRaining()) oakExplains($, 'rainbow').catch((err) => logOnce($, err))
        if (counts) comfortOrCheer(failed)
        // The calls all over, a line out long enough may hook something
        if (S.runningTools.size === 0) {
          if (counts && !S.choosing) reelIn($).catch((err) => logOnce($, err))
          else S.fishFrom = null
        }
        S.verdicts.delete(id)
      }
      S.alertTools.delete(name)
    }
  })

  // A skill you type as /name runs as a command, with no Skill call, and a forked one
  // also spawns no agent, so the command running is the only sign of it. A command from
  // your own files, a plugin, or an MCP server counts as a skill; Claude Code's built-in
  // commands, and /pokemon itself, don't. The disc shows for a moment.
  on('command.run', async ($, e, next) => {
    if (e.command !== 'pokemon') markSkillCommand($, e.command).catch((err) => logOnce($, err))
    return next(e)
  })

  // Note what the permission check decides for the main loop's calls, so a call it
  // denies isn't taken for a tool failing
  on('tool.check', async ($, e, next) => {
    const result = await next(e)
    try {
      const crewCall = S.crew.some((m) => (m.tools ?? []).some((t) => t.call === e.tool_use_id))
      if (e.tool_use_id !== undefined && (S.runningTools.has(e.tool_use_id) || crewCall)) S.verdicts.set(e.tool_use_id, result?.decision)
    } catch (err) {
      logOnce($, err)
    }
    return result
  })

  // Each subagent the Agent tool starts is a Poké Ball in the party along the left of
  // the strip, until its turn ends or the agent list stops reporting it at work, and the
  // next mon from the box waits in it to step out
  on('agent.spawn', async ($, e, next) => {
    const result = await next(e)
    if (result?.agentId) {
      S.party = joinParty(S.party, result.agentId, S.tick)
      await joinCrewFor($, result.agentId, e.subagentType).catch((err) => logOnce($, err))
      // The first one a party mon comes out for, Oak says how it goes
      if (S.crew.some((member) => member.id === result.agentId)) oakExplains($, 'party-ball').catch((err) => logOnce($, err))
      await noteAgentType($, e.subagentType).catch((err) => logOnce($, err))
      // The Party tab tells who works now
      panesChanged()
    }
    return result
  })

  // The effort a main turn asks of the model, as its first request names it, kept for the turn's
  // end to count: a level, as a number would say nothing beside the model. Only that first step
  // of the main agent's is hooked, so the rest of its reply streams by without a stop in the mod
  // for each piece. Stopped early, as an interrupted turn stops it, the engine closes the stream
  // beneath itself.
  on('turn.step', { index: 0 }, async function* ($, e, next) {
    if (!e.agentId) S.turnEffort = typeof e.effort === 'string' ? e.effort : null
    const stream = next(e)
    while (true) {
      const { value, done } = await stream.next()
      if (done) return value
      yield value
    }
  })

  // A subagent's model thinking shows as dots in its party mon's bubble, until it writes,
  // calls a tool, or stops.
  on('turn.step', { agentId: /./ }, async function* ($, e, next) {
    const stream = next(e)
    try {
      while (true) {
        const { value, done } = await stream.next()
        if (done) return value
        if (e.agentId && THOUGHT_KINDS.has(value?.kind)) S.crew = crewThinking(S.crew, e.agentId, value.kind === 'thinking')
        yield value
      }
    } finally {
      if (e.agentId) S.crew = crewThinking(S.crew, e.agentId, false)
    }
  })
}
