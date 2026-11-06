import { callBuddy } from './buddy.js'
import { backUp, moveOldBackups, SESSION_GAP_MS } from './backups.js'
import { drawBandEgg, drawBandPresent, drawBuddies, festiveBackdrop, drawEggRow, drawPresentRow, drawScene, inkFor, rowsWanted } from './band.js'
import { clearAlert, raiseAlert } from './bubble.js'
import { TICK_MS } from './constants.js'
import { crewThinking, crewToolEnds, crewToolStarts } from './crew.js'
import { feed, flinch, pet, step } from './motion.js'
import { applyImageMode, drawsImages } from './paint.js'
import { joinParty } from './party.js'
import { keepMetDates } from './play/anniversary.js'
import { birthdayPicker, welcomeLine, welcomeScreen } from './play/welcome.js'
import { S } from './state.js'
import { nameOf } from './records.js'
import { markActive } from './status.js'
import { projectOf } from './stories.js'
import { endAgent } from './team.js'
import { chargedWild, WILD_TURNS } from './wild.js'
import { clearSky, failedCall, isDownpour, isRaining } from './weather.js'
import { oakExplains } from './play/lore.js'
import { logOnce } from './play/errors.js'
import { gymLeaderLine, gymLeaderRow, gymTrainerRow, LEADER_ROWS, shownTrainerKey, switchPick, trainerRowRows, trainerTeamRows } from './play/gyms.js'
import { nextUpButtons } from './play/league.js'
import { FRIENDS_PANE_ID, JOURNAL_PANE_ID, leavePane, openPane, openReviewBehind, PANE_ID, panesChanged, readTab, sayBandWaits, SETTINGS_PANE_ID, tabsChanged } from './play/panes.js'
import { countUp, forgetOldKeys } from './play/saving.js'
import { seedJournal, tally, tallyAll } from './play/journaling.js'
import { frameDrawn, readFrame } from './play/blitting.js'
import { probeDraw } from './play/probe.js'
import { loadedWithin, saveLoaded, untilLoaded } from './play/loaded.js'
import { announceEvent, LONG_THOUGHT_MS, maybeSpawn, noteTool } from './play/spawning.js'
import { bugAfter, fleeWild } from './play/battling.js'
import { announceUnlocks, crewXp, gainXp, teachMoves } from './play/growth.js'
import { eggStep, eggTurn, saveEggSteps } from './play/hatching.js'
import { nameTrainer } from './play/onboarding.js'
import { loadSave, settleShown, themeInk } from './play/loading.js'
import { beat, joinCrewFor, unmarkSession } from './play/sessions.js'
import { checkNeglect } from './play/health.js'
import { syncBuddies } from './play/buddying.js'
import { waterGarden } from './play/garden.js'
import { newsOnDesktop, openNewsOnce } from './play/news.js'
import { checkTrainer } from './play/trainerlevel.js'
import { OPTIONS, pokemonCommand } from './play/pokemon.js'
import { BAND_BUTTON, battleButtons, clientFaulted, focusButton, photoButton, FRAME_GOLD, FRAME_GREY, FRAME_ROWS, PANE_BUTTON, retryClients, UNFOLD_BUTTON, buttonsClient, careButtons, evolveButtons, pressButton, topButtons, topRowRows, TOP_ROW_GAP, focusTip, sessionsButton, touchSpots, isField, sendField } from './play/buttons.js'
import { bagNow, pickUp } from './play/bag.js'
import { registerTabs } from './play/tabs.js'
import { tick } from './play/ticking.js'
import { markWorked } from './play/streak.js'
import { questEvent } from './play/quests.js'
import { stepRoute } from './play/routing.js'
import { realPlaceIndex } from './routes.js'
import { castLine } from './fishing.js'
import { reelIn } from './play/fishing.js'
import { errandEvent } from './play/errands.js'
import { drawBandErrand, drawErrandRow, errandRows, sizeOak } from './play/errandpane.js'
import { flushToasts } from './play/toasts.js'
import { focusLeft, focusOn } from './focus.js'
import { drawTodayStrip, todayRows } from './play/today.js'
import { noteAgentType } from './play/teams.js'
import { bandRows } from './layout.js'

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
// The rows the gym battle's switch button takes over the scene
const SWITCH_ROWS = 2
// The row the Focus button takes at the pane's foot
const FOCUS_ROWS = 1
// A mon's pane narrower than this draws compact
const NARROW_COLUMNS = 48

// A gym's leader while the battle lasts, and a moment after, as the pane and the band draw
// them: their row, and under it a button to switch to a mon of yours with the edge over the
// leader's mon standing. Between the battles of a run at the Plateau, the buttons are the
// next trainer's and a Potion's, from the bag given. With big, the pane has room for the
// trainer's big row under the rest, and they and their buttons go there instead, in row.
function gymSide(elements, bag, compact = false, big = false) {
  const pick = switchPick()
  const label = () => (compact ? '🔁 ' + nameOf(pick) : '🔁 Switch to ' + nameOf(pick) + ', who has the edge')
  // The pane frames the next trainer's button and the Potion's, the band too short for frames
  const nextUp = nextUpButtons(bag, compact).map((b) => (compact ? b : { ...b, frame: b.key === 'gym-challenge' ? FRAME_GOLD : FRAME_GREY }))
  const client = pick ? buttonsClient(elements, 'gym-switch', [{ key: 'gym-switch-' + pick, label: label() }]) : nextUp.length > 0 ? buttonsClient(elements, 'gym-next', nextUp) : null
  if (big) return { leader: [], button: [], framed: false, row: gymTrainerRow(elements, client ? [client] : []) }
  const button = client ? [elements.Box({ paddingLeft: compact ? 1 : 2, flexShrink: 0, children: [client] })] : []
  return { leader: gymLeaderRow(elements, compact), button, framed: !pick && nextUp.length > 0 && !compact, row: [] }
}
// The turn.step chunks that start or end a subagent's thinking
const THOUGHT_KINDS = new Set(['thinking', 'text', 'tool', 'stop'])
// Tools that ask you something
const QUESTION_TOOLS = ['AskUserQuestion', 'ExitPlanMode']
// A minute after a turn with no word from you, the "!" shows for two
const IDLE_WAIT_MS = 60 * 1000
// What core tells the model when you turn a call down at its dialog or interrupt it.
// Nothing else marks a refusal there, so the wording is the one sign.
const REFUSED = /The user doesn't want to (proceed with this tool use|take this action)|\[Request interrupted by user/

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
// mark in its bubble; tests passing clear the sky too, and call a buddy over to cheer. Tests
// that fail have the mon's bubble hold a warm heart a while, and a buddy come to comfort it.
function cheerWork(tool, command, result, failed) {
  if (!['Bash', 'PowerShell'].includes(tool)) return
  const tests = TEST_RUN.test(String(command ?? ''))
  if (!tests && !GIT_LANDS.test(String(command ?? ''))) return
  const output = [result?.text, result?.result?.stdout, result?.result?.stderr].filter((t) => typeof t === 'string').join('\n')
  if (tests && (failed || TESTS_FAILED.test(output))) {
    S.comfortUntil = S.tick + COMFORT_TICKS
    callBuddy('comfort')
    return
  }
  if (failed) return
  S.cheerUntil = S.tick + CHEER_TICKS
  if (tests) {
    S.comfortUntil = 0
    clearSky()
    callBuddy('cheer')
  }
  S.hopStart = S.tick
  markActive()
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

async function settleTurn($, e, calls) {
  await saveEggSteps($).catch((err) => logOnce($, err))
  if (!calls) return
  const together = (await gainXp($, e.durationMs ?? 0).catch((err) => logOnce($, err))) ?? []
  // The turn, its time, its project, and the tools it called, for the year in review, and
  // each mon's time with you, for the week's
  const tools = Object.entries(calls).map(([tool, n]) => ['tools', tool, n])
  const project = projectOf(S.cwd)
  const spent = together.map((name) => ['together', name, e.durationMs ?? 0])
  const place = realPlaceIndex() >= 0 ? [['places', String(realPlaceIndex()), 1]] : []
  await tallyAll($, [['turns', null, 1], ['workMs', null, e.durationMs ?? 0], ...(project ? [['projects', project, 1]] : []), ...tools, ...spent, ...place])
  await stepRoute($).catch((err) => logOnce($, err))
  await countUp($, 'turnsTotal').catch((err) => logOnce($, err))
  // The turn counted, a level it reaches opens first, so its Egg comes before the turn's own
  await checkTrainer($).catch((err) => logOnce($, err))
  await eggTurn($).catch((err) => logOnce($, err))
  await markWorked($, await $.clock.now()).catch((err) => logOnce($, err))
  await questEvent($, 'turn')
  await errandEvent($, 'turn', e.durationMs ?? 0)
  await pickUp($, Number(await $.store.get('turnsTotal')) || 0).catch((err) => logOnce($, err))
  await teachMoves($, calls).catch((err) => logOnce($, err))
  await announceUnlocks($).catch((err) => logOnce($, err))
}


export function register(on) {
  on('session.start', async ($, e, next) => {
    S.sessionToken = Math.random().toString(36).slice(2)
    S.cwd = e.cwd ?? null
    await $.command.register({
      name: 'pokemon',
      description: 'Pick the Pokémon above the prompt, pet it, feed it, put it to sleep, make it attack, list its moves, evolve it, or check your Pokédex',
      argumentHint: '[' + OPTIONS.join('|') + ']',
      immediate: true,
    })
    // Backups kept under the mod's old name join the ones kept now, before the next is made
    await moveOldBackups($).catch((err) => logOnce($, err))
    await backUp($, { gapMs: SESSION_GAP_MS }).catch((err) => logOnce($, err))
    await loadSave($)
    await keepMetDates($).catch((err) => logOnce($, err))
    await seedJournal($).catch((err) => logOnce($, err))
    announceEvent($).catch((err) => logOnce($, err))
    forgetOldKeys($).catch((err) => logOnce($, err))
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
    // Tabs drawn before the save came in, the Bag's rod from the badges among them, draw anew
    panesChanged()
    $.ui.invalidate('ui.render')
    // What the start brought, a birthday and its present, out as one
    flushToasts($)
    $.clock.every(TICK_MS, () => tick($))
    return next(e)
  })

  // Follow the theme, so the bubble and the Zs stay visible on its background
  on('config.set', { key: 'theme' }, async ($, e, next) => {
    const result = await next(e)
    if (result?.value !== undefined) {
      S.ink = inkFor(result.value)
      $.ui.invalidate('ui.render')
    }
    return result
  })

  on('command.run', { command: 'pokemon' }, async ($, e) => {
    const reply = await pokemonCommand($, e)
    // What it changed, the tabs show once it's done
    panesChanged()
    flushToasts($)
    return reply
  })

  // Typing or sending a prompt wakes the mon up and answers its "!"
  on('prompt.edit', async ($, e, next) => {
    markActive()
    clearAlert()
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    markActive()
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
    S.nowMs = await $.clock.now()
    if (S.lastTurnAt !== null && S.nowMs - S.lastTurnAt >= GREET_AFTER_MS) callBuddy('greet')
    S.lastTurnAt = S.nowMs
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
    // A foe left uncaught for WILD_TURNS main turns moves on, but not a gym's leader
    if (!e.agentId && S.wild?.phase === 'battle' && !S.wild.asleep && !S.wild.gym && S.wild.hp > 0) {
      S.wild = { ...S.wild, turns: S.wild.turns + 1 }
      if (S.wild.turns >= WILD_TURNS) fleeWild($)
    }
    if (!e.agentId) {
      // A turn ending before the save is loaded is settled once it is
      const calls = S.saveLoaded ? answeredCalls(e) : undefined
      settling = settling
        .then(untilLoaded)
        .then(() => settleTurn($, e, calls === undefined ? answeredCalls(e) : calls))
        .then(() => flushToasts($))
        .catch((err) => logOnce($, err))
    }
    return next(e)
  })

  // A session ending right after a turn, as a -p run does, saves what the turn earned
  // first, within the short time the end allows
  on('session.end', async ($, e, next) => {
    // A session whose save never loaded has no turn to settle, and mustn't wait on one
    if (S.saveLoaded) await settling
    await unmarkSession($).catch((err) => logOnce($, err))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const desktop = e.surface === 'desktop'
    if ((e.surface !== 'terminal' && !desktop) || e.props.hasSurvey) {
      if (!S.paneShown) S.bandId = null
      return next(e)
    }
    if (S.working !== e.props.isWorking) {
      S.working = e.props.isWorking
      // The pane hears of a turn through the band, so it draws again with it
      if (S.paneShown) $.ui.invalidate('ui.render')
    }
    if (!S.working) S.thinking = false
    if (S.paneShown) return next(e)
    probeDraw('band')
    frameDrawn()
    await readFrame($)
    await readTab($, 'main')
    const elements = $.ui.resolve(e)
    const careButton = e.surface === 'desktop' ? careButtons(elements) : undefined
    const touchSpot = e.surface === 'desktop' ? touchSpots(elements) : undefined
    // The terminal's band has no room of its own for the Egg or a present, so they're drawn in
    // the scene; the desktop's stands them at the band's left end, with their buttons
    S.eggInRow = false
    S.presentInRow = false
    const ready = desktop && S.egg?.ready && !S.hatching
    const hatchButton = ready ? buttonsClient(elements, 'hatch', [{ key: 'hatch-egg', label: '🥚 Hatch!', variant: 'primary' }]) : null
    const opens = desktop && S.presents.length > 0 && !S.opening && !S.opened
    const openButton = opens ? buttonsClient(elements, 'open-present', [{ key: 'open-present', label: '🎁 Open!', variant: 'primary' }]) : null
    const bag = desktop && !S.choosing ? await bagNow($) : {}
    const evolveButton = desktop && !S.choosing ? evolveButtons(elements, bag) : null
    // A gym's leader stands at the band's left end, its switch button under them
    const gym = desktop && !S.choosing ? gymSide(elements, bag, true) : { leader: [], button: [] }
    const leader = gym.leader.length > 0 || gym.button.length > 0 ? [elements.Box({ key: 'band-gym', flexDirection: 'column', flexShrink: 0, children: [...gym.leader, ...gym.button] })] : []
    // While a leader stands there, the Egg, a present, and an evolution's button step aside,
    // kept out of the scene too, so the battle, the meters, and the battle buttons all fit
    const aside = leader.length > 0
    if (aside) {
      S.eggInRow = S.egg !== null
      S.presentInRow = S.presents.length > 0
    }
    const others = aside ? [] : [...drawBandEgg(elements, hatchButton), ...drawBandPresent(elements, openButton), ...drawBandErrand(elements), ...(evolveButton ? [evolveButton] : [])]
    const left = S.choosing ? [] : desktop ? [...leader, ...others] : gymLeaderLine(elements)
    // Until a partner is chosen the band says how to choose one in place of the scene
    const corner = S.choosing
      ? [welcomeLine(elements)]
      : drawScene(elements, e, { maxRows: e.props.maxRows, bodyColumns: e.props.bodyColumns, buttons: battleButtons(elements), careButton, touchSpot })
    const { Box } = elements
    // On the desktop a button at the band's right end, past the mon and its meters, moves the
    // mon back to its pane
    const toPane = desktop ? [buttonsClient(elements, 'to-pane', [PANE_BUTTON])] : []
    const theirs = await next(e)
    // The scene, its meters, and its buttons keep their width
    const right = Box({ flexDirection: 'row', flexShrink: 0, children: [...corner, ...toPane] })
    const backdrop = desktop && !S.choosing ? festiveBackdrop(elements) : []
    const middle = [...(theirs ? [Box({ flexGrow: 1, children: [theirs] })] : []), ...backdrop]
    // With nothing of the engine's there, the decorations run the band's whole room up to the
    // scene, and the gym's leader, the Egg, and a present stand over their left end
    if (backdrop.length > 0 && !theirs && left.length > 0) {
      return Box({
        position: 'relative',
        children: [
          Box({ flexDirection: 'row', justifyContent: 'space-between', children: [...backdrop, right] }),
          Box({ position: 'absolute', top: 0, left: 0, flexDirection: 'row', children: left }),
        ],
      })
    }
    return Box({
      flexDirection: 'row',
      justifyContent: theirs || left.length > 0 ? 'space-between' : 'flex-end',
      children: [...(left.length > 0 ? [Box({ flexDirection: 'row', children: left })] : []), ...middle, right],
    })
  })

  // Docked, the pane runs floor to ceiling, and the scene sits at its top edge
  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e, next) => {
    // A last draw of the pane as it closes leaves the scene on the band
    // Nor does it draw before the save is loaded, which would show the defaults, Abra
    if ((e.surface !== 'terminal' && e.surface !== 'desktop') || S.paneClosed || !S.saveLoaded) return next(e)
    probeDraw('pane')
    frameDrawn()
    await readFrame($)
    await readTab($, 'main')
    const wasShown = S.paneShown
    S.paneShown = true
    // The band stops drawing the scene once the pane does
    if (!wasShown) $.ui.invalidate('ui.render')
    const elements = $.ui.resolve(e)
    const { Box } = elements
    if (S.choosing) return welcomeScreen(elements, e)
    // On the desktop the pane's image fills its width, so the mon grows and shrinks with it
    const desktop = e.surface === 'desktop'
    const careButton = desktop ? careButtons(elements) : undefined
    const touchSpot = desktop ? touchSpots(elements) : undefined
    // An Egg ready to hatch waits for its button
    const ready = desktop && S.egg?.ready && !S.hatching
    const hatchButton = ready ? buttonsClient(elements, 'hatch', [{ key: 'hatch-egg', label: '🥚 Hatch!', variant: 'primary', frame: FRAME_GOLD }]) : null
    // A present waits for its button too
    const opens = desktop && S.presents.length > 0 && !S.opening && !S.opened
    const openButton = opens ? buttonsClient(elements, 'open-present', [{ key: 'open-present', label: '🎁 Open!', variant: 'primary', frame: FRAME_GOLD }]) : null
    // The desktop keeps a row of buttons along the pane's top, over the scene: the band's on
    // its left, the rest on its right. Folded, only ⋯ shows, in the corner over the scene.
    S.narrow = desktop && e.props.bodyColumns < NARROW_COLUMNS
    S.paneColumns = e.props.bodyColumns
    const unfolded = desktop && S.paneButtonsOpen
    const topRow = unfolded ? [buttonsClient(elements, 'to-band', [BAND_BUTTON]), topButtons(elements)] : []
    // ⇩ keeps a gap of its own from the rest, however they wrap beside it
    const top = unfolded ? [Box({ flexDirection: 'row', justifyContent: 'space-between', columnGap: TOP_ROW_GAP, paddingLeft: 2, paddingRight: 2, marginBottom: 1, children: topRow })] : []
    const fold = desktop && !unfolded ? [Box({ position: 'absolute', top: 0, right: 2, children: [buttonsClient(elements, 'card', [UNFOLD_BUTTON])] })] : []
    // The day at a glance, under the buttons along the top
    const today = desktop ? drawTodayStrip(elements) : []
    // A gym's leader stands over the scene, their switch button under them, or has a big row
    // under the rest when the rows the scene and those under it want leave room for it. That's
    // decided once a trainer and pane size, so the row doesn't come and go as their mons walk in
    // or a row under the scene comes or goes.
    const trainer = desktop ? shownTrainerKey() : null
    // Professor Oak big when the rows the scene and those under it want leave room for him
    const over = (unfolded ? topRowRows() : 0) + todayRows(today)
    // A trainer's leader line and button over the scene, the most they take
    const leaderMost = trainer === null ? 0 : LEADER_ROWS + SWITCH_ROWS + FRAME_ROWS
    const room = e.props.scroll.bodyRows - FOCUS_ROWS - (desktop && focusOn() ? 1 : 0) - over - rowsWanted() - leaderMost
    if (desktop) sizeOak(room, [e.props.scroll.bodyRows, e.props.bodyColumns, over, trainer].join(' '))
    const others = over + errandRows()
    const sized = [trainer, e.props.scroll.bodyRows, e.props.bodyColumns, others].join(' ')
    if (S.trainerRowFor !== sized) {
      const rows = trainer === null ? 0 : trainerRowRows(e.props.bodyColumns)
      // The scene as tall as the trainer's tallest mon makes it, whichever is out now
      const scene = trainer === null ? 0 : Math.max(0, trainerTeamRows() - bandRows())
      const spare = e.props.scroll.bodyRows - FOCUS_ROWS - (desktop && focusOn() ? 1 : 0) - others - rowsWanted() - scene
      S.trainerRowFor = sized
      S.trainerRows = rows > 0 && spare >= 1 + rows ? rows : 0
      S.trainerFit = trainer === null ? null : rows + 1 + ' rows wanted, ' + spare + ' spare'
    }
    const big = trainer !== null && S.trainerRows > 0
    const gym = desktop ? gymSide(elements, await bagNow($), false, big) : { leader: gymLeaderLine(elements), button: [], row: [] }
    const leader = [...gym.leader, ...gym.button]
    const leaderRows = desktop ? LEADER_ROWS : 1
    // Focus at hand in the bottom right corner, Cozy mode too, and a small DEBUG in the left one
    // while debug is on, a docked pane's spare rows pushing them down to the corners
    const debugWords = S.probe ? [elements.Text({ dimColor: true, children: ['DEBUG' + (trainer !== null && S.trainerFit ? '  · trainer row: ' + S.trainerFit : '')] })] : []
    // With more sessions open than this one, how many, their projects named under the pointer
    const sessions = S.sessionsOpen.length > 1 ? [sessionsButton(elements)] : []
    const debugMark = Box({ flexDirection: 'row', gap: 2, alignItems: 'center', children: [...sessions, ...debugWords] })
    // Over the 🎧 its words while the pointer is, and else the minutes of focus left while it's
    // on, the corner's own Client too small to hold them
    const overFocus = S.focusHover ? focusTip() : focusOn() ? focusLeft() + ' min' : null
    const words = (text) => elements.Text({ dimColor: true, wrap: 'truncate-end', children: [text] })
    const focusRow = desktop && focusOn() ? [Box({ flexDirection: 'row', justifyContent: 'flex-end', paddingX: 2, children: [words(overFocus)] })] : []
    const focusWords = overFocus && focusRow.length === 0 ? [Box({ position: 'absolute', top: -1, right: 2, children: [words(overFocus)] })] : []
    const focus = desktop ? [Box({ flexGrow: 1 }), ...focusRow, Box({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingX: 2, children: [debugMark, Box({ flexDirection: 'row', gap: 1, children: [photoButton(elements), focusButton(elements)] }), ...focusWords] })] : []
    const maxRows = e.props.scroll.bodyRows - (desktop ? FOCUS_ROWS + focusRow.length : 0) - (unfolded ? topRowRows() : 0) - todayRows(today) - (gym.leader.length > 0 ? leaderRows : 0) - (gym.button.length > 0 ? SWITCH_ROWS + (gym.framed ? FRAME_ROWS : 0) : 0) - (big ? 1 + S.trainerRows : 0)
    // An evolution the mon is ready for that waits for you has its button under the mon's meters
    const evolveButton = desktop ? evolveButtons(elements, await bagNow($), true) : null
    const site = { maxRows, bodyColumns: e.props.bodyColumns, buttons: battleButtons(elements), fill: desktop, careButton, touchSpot, hatchButton, openButton, evolveButton }
    const corner = drawScene(elements, e, site)
    // Each buddy gets a row of its own under the scene while the pane has room for it
    const buddies = drawBuddies(elements, e, site)
    // The desktop gives the Egg a row of its own under the buddies, when there's room
    const egg = desktop ? drawEggRow(elements, site) : []
    if (!desktop) S.eggInRow = false
    if (hatchButton && !S.eggInRow) egg.push(Box({ marginTop: 1, paddingLeft: 2, children: [hatchButton] }))
    // And a present one of its own under the Egg's
    const present = desktop ? drawPresentRow(elements, site) : []
    if (!desktop) S.presentInRow = false
    if (openButton && !S.presentInRow) present.push(Box({ marginTop: 1, paddingLeft: 2, children: [openButton] }))
    // And someone of an errand, with something to say or to pick, last
    const errand = desktop ? drawErrandRow(elements) : []
    const docked = e.props.placement === 'dock'
    return Box({
      flexDirection: 'column',
      justifyContent: 'flex-start',
      position: 'relative',
      height: docked ? e.props.scroll.bodyRows : undefined,
      children: [...top, ...today, ...(desktop && S.askBirthday ? [birthdayPicker(elements)] : []), ...leader, Box({ flexDirection: 'row', justifyContent: 'flex-end', children: corner }), ...buddies, ...egg, ...present, ...gym.row, ...errand, ...focus, ...fold],
    })
  })

  // A desktop Client of the mod failed, so every one is drawn anew under fresh keys
  on('ui.fault', async ($, e, next) => {
    clientFaulted($, e.phase)
    return next(e)
  })

  // A desktop button pressed, posted by the Client that draws it
  on('ui.message', async ($, e, next) => {
    if (!(await loadedWithin($))) return next(e)
    if (typeof e.data?.press === 'string') {
      await pressButton($, e.data.press)
      // What the press changed, the tabs show once it's done
      panesChanged()
    }
    // The pointer over the 🎧, for the pane to show its words
    if (e.data?.hover === 'focus') {
      S.focusHover = e.data.over === true
      $.ui.invalidate('ui.render')
    }
    if (typeof e.data?.trainerName === 'string') await nameTrainer($, e.data.trainerName)
    // The note's field typed in, the Friends tab drawn again with its count, the field left be
    if (e.data?.typing === 'giftNote' && Number.isInteger(e.data.length)) {
      S.noteTyped = e.data.length
      S.paneTrees.delete(FRIENDS_PANE_ID)
      $.ui.invalidate('ui.render')
    }
    // The tabs' fields, what's typed in one
    for (const [key, text] of Object.entries(e.data ?? {})) {
      if (!isField(key) || typeof text !== 'string') continue
      await sendField($, key, text)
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

  // The desktop app joins the session after it starts, so the year in review and What's new
  // open then
  on('session.attach', async ($, e, next) => {
    const result = await next(e)
    if (e.surface === 'desktop') {
      await (S.paneOn ? openReviewBehind($) : sayBandWaits($)).catch((err) => logOnce($, err))
      await openNewsOnce($).catch((err) => logOnce($, err))
    }
    return result
  })

  // Closed by hand, the scene goes back to the band and stays there
  on('ui.close', async ($, e, next) => {
    const result = await next(e)
    if (e.id === JOURNAL_PANE_ID) S.journalOpen = false
    // Its button comes back to the pane's top row
    S.openTabs.delete(e.id)
    $.ui.invalidate('ui.render')
    if (e.id !== PANE_ID) return result
    S.paneClosed = true
    leavePane($)
    if (e.origin === 'person') {
      S.paneOn = false
      await $.store.set('pane', false)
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
        const counts = !refused && !next.signal?.aborted && S.verdicts.get(id) !== 'deny' && (await loadedWithin($))
        if (failed && counts) {
          flinch()
          const dry = !isRaining()
          const calm = !isDownpour()
          failedCall()
          if (dry && isRaining()) tally($, 'rains')
          if (dry && isRaining()) await oakExplains($, 'rain').catch((err) => logOnce($, err))
          if (calm && isDownpour()) await oakExplains($, 'downpour').catch((err) => logOnce($, err))
          questEvent($, 'failed')
          S.cleanSince = S.tick
        }
        if (counts && !S.choosing) await bugAfter($, name, failed).catch((err) => logOnce($, err))
        if (counts && !failed && !S.choosing) await eggStep($).catch((err) => logOnce($, err))
        if (counts && !failed && !S.choosing) waterGarden()
        // Tests passing in the rain clear it with a rainbow
        const wet = isRaining()
        if (counts) cheerWork(name, e.command, result, failed)
        if (wet && !isRaining()) await oakExplains($, 'rainbow').catch((err) => logOnce($, err))
        if (counts) comfortOrCheer(failed)
        // The calls all over, a line out long enough may hook something
        if (S.runningTools.size === 0) {
          if (counts && !S.choosing) await reelIn($).catch((err) => logOnce($, err))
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
    if (e.command !== 'pokemon') await markSkillCommand($, e.command).catch((err) => logOnce($, err))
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
      await noteAgentType($, e.subagentType).catch((err) => logOnce($, err))
      // The Party tab tells who works now
      panesChanged()
    }
    return result
  })

  // A subagent's model thinking shows as dots in its party mon's bubble, until it writes,
  // calls a tool, or stops. Only a subagent's steps are hooked, so the main agent's reply
  // streams by without a stop in the mod for each piece.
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
