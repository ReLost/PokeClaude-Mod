// The band's clock: every tick the scene steps on, and each job that runs now and then runs
// at its own cadence; a part that throws is logged, and the rest of the tick goes on

import { backUpWhenDue } from '../backups.js'
import { buddyRows, stepBuddies } from '../buddy.js'
import { stepTrails } from '../trail.js'
import { TIREDNESS_TICKS } from '../fatigue.js'
import { bandRows, stripTarget } from '../layout.js'
import { step } from '../motion.js'
import { ruinsOpen } from '../ruins.js'
import { S } from '../state.js'
import { stepCrewMons } from '../team.js'
import { AUTO_TICKS, stepAuto } from './autopilot.js'
import { stepWildPhase } from './battling.js'
import { blitBuddy, blitFrame, frameTicks, nextFrame, redrawSvg } from './blitting.js'
import { syncBuddies } from './buddying.js'
import { stepAnniversaries } from './anniversary.js'
import { stepElm } from './elm.js'
import { stepJohto } from './departing.js'
import { orangeDue, stepOrange } from './orange.js'
import { stepGrove } from './islandlife.js'
import { stepJohtoIntro } from './johtointro.js'
import { stepAwayCatches } from './awaycatch.js'
import { stepHabitats } from './habitats.js'
import { stepOwedItems } from './bag.js'
import { noteFullMoon, stepEventDay } from './spawning.js'
import { offerBuddy } from './lore.js'
import { stepBuddyVisits } from './buddyvisits.js'
import { stepClients, tipButtons } from './buttons.js'
import { stepDefense } from './defending.js'
import { logOnce } from './errors.js'
import { stepEvolution } from './evolving.js'
import { GARDEN_TICKS, stepGardenGuest, stepShuckleJuice, tendGarden } from './garden.js'
import { retireOakNews } from './guide.js'
import { grantGymTms, resumeBattle, stepBattleBack, stepVisit, tellGymOpen } from './gyms.js'
import { resumeWaiting } from './battlesave.js'
import { checkTiredness, STAT_REDRAW_TICKS, stepOwed } from './growth.js'
import { EGG_SAVE_TICKS, saveEggSteps, stepHatch } from './hatching.js'
import { checkNeglect, settleAway, stepDown } from './health.js'
import { drawFronted, drawTabs, FRONTED_TICKS, openPane, PANE_REFRESH_TICKS, paneTitle, refreshTabs, tabChangedAlone, tabsChanged } from './panes.js'
import { partyWork } from './partypane.js'
import { TICK_MS } from '../constants.js'
import { TELEPORT_TICKS } from '../teleport.js'
import { stepOpen } from './presents.js'
import { anyPartner } from './onboarding.js'
import { probeTick, saveProbe } from './probe.js'
import { drawPerfDue } from './drawperf.js'
import { stepTrainerWalk } from './trainerwalking.js'
import { stepRocketMotto } from './story.js'
import { stepWelcomeSecrets } from './secretwelcome.js'
import { syncElsewhere } from './elsewhere.js'
import { stepCardFlourish, stepCardGesture } from './cardpane.js'
import { stepDexMove } from './dexmove.js'
import { stepOverslept } from './onboarding.js'
import { stepTeamVisit } from './teamvisits.js'
import { tellOutfits } from './outfits.js'
import { RESEARCH_TICKS, settleResearch } from './researching.js'
import { refreshLook } from './looking.js'
import { rateDex } from './oakreports.js'
import { stepCall } from './calling.js'
import { stepLab } from './labpane.js'
import { stepRuins } from './ruinspane.js'
import { stepWalls } from './ruinswords.js'
import { stepNotebook } from './ruinsnotes.js'
import { eatRoomSnack, stepRoomTab, tellRoomNews } from './roompane.js'
import { alone, beat, BEAT_TICKS, PARTY_SYNC_TICKS, resyncMeters, stepWake, SYNC_TICKS, syncParty, syncSessions } from './sessions.js'
import { checkTrainer, TRAINER_TICKS } from './trainerlevel.js'
import { reloadingNow, tellLostSave } from './trainer.js'
import { lookForUpdate } from './updates.js'
import { stepCozyRanch, stepRanchTab } from './ranch.js'
import { releaseDigHelper, settleDigHelper } from './ruinsdig.js'
import { settleGardenHelpers } from './gardenwork.js'
import { settleIncubatorHelpers } from './incubatorwork.js'
import { settleReaders } from './ruinswork.js'
import { settleCenter } from './centerwork.js'
import { settleDojo } from './dojowork.js'
import { settleIce } from './icework.js'
import { settleForge } from './forgework.js'
import { settleCouriers } from './courierwork.js'
import { stepAlph } from './alph.js'
import { PARTY_PANE_ID, SETTINGS_PANE_ID } from './paneids.js'

// How often the Settings tab's draw timings are drawn again, while a measure runs
const PERF_REDRAW_TICKS = 5000 / TICK_MS
// The dig's helper settled again each second
const SETTLE_DIG_TICKS = 1000 / TICK_MS

// How often a session looks whether a backup is due, a long one backing up hourly
const BACKUP_TICKS = 60 * 1000 / TICK_MS
// The heavier periodic jobs each start on a tick of their own, a little before the half minute or
// the minute the rest count from, one no sync, refresh, or beat shares, so their reads and their
// work never land on one tick together
const TRAINER_AT = TRAINER_TICKS - 60
const GARDEN_AT = GARDEN_TICKS - 20
const RESEARCH_AT = RESEARCH_TICKS - 90
const BACKUP_AT = BACKUP_TICKS - 140
// Alone, nothing but this session writes the store: the buddies as another session left them are
// read, and the Egg's steps saved for another to show, this many times less often
const ALONE_BUDDY_SYNCS = 5
const ALONE_EGG_SAVES = 6
const MINUTE_TICKS = 60 * 1000 / TICK_MS

// How often the welcome's breathing starters draw again. In Free and Cozy mode they stand
// still over the list of every mon, a tree many times bigger, drawn again only on a click.
const WELCOME_FRAME_TICKS = 3

// A step of the tick that throws is logged, and the steps after it still run, the clock with them
function guarded($, run) {
  try {
    run()
  } catch (err) {
    logOnce($, err)
  }
}

// The steps of a periodic job, one after another, each on its own footing: one that throws is
// logged and the rest still run, where a single chain would lose them all to the first failure
// and, with logOnce, go quiet about it after the first time. A step that returns nothing is
// awaited all the same, so a job standing for another's turn still holds its place in the order.
export async function steps($, ...runs) {
  for (const run of runs) {
    try {
      await run()
    } catch (err) {
      logOnce($, err)
    }
  }
}

// A periodic job still running when its turn comes again, as on a desktop slow to answer, is
// left to finish rather than started beside itself, which would only pile up more work and let
// two runs claim the same thing; one running past STUCK_TICKS is taken for lost
const STUCK_TICKS = 60 * 1000 / TICK_MS
const running = new Map()
export function single($, name, run) {
  if (running.has(name) && S.tick - running.get(name) < STUCK_TICKS) return
  const startedAt = S.tick
  running.set(name, startedAt)
  Promise.resolve()
    .then(run)
    .catch((err) => logOnce($, err))
    .finally(() => {
      if (running.get(name) === startedAt) running.delete(name)
    })
}

// The band and a buddy's row grow and shrink back around a Transform or a foe taller than the
// buddy, and the strip around a wild mon's visit: the band and the pane's scene drawn again, which
// read the scene's count, never the other tabs, each sent anew with every draw
export function fitRows($) {
  if (bandRows() !== S.drawnRows) {
    S.drawnRows = bandRows()
    S.tabsDirty.add('main')
  }
  // Asked for once a height, not every tick till a draw comes, as a pane out of sight draws none
  for (const b of S.buddies) if (buddyRows(b) === b.drawnRows) b.askedRows = null
  const grown = S.buddies.filter((b) => b.shown && buddyRows(b) !== b.drawnRows && buddyRows(b) !== b.askedRows)
  for (const b of grown) b.askedRows = buddyRows(b)
  if (grown.length > 0) S.tabsDirty.add('main')
  if (S.bandId !== null && stripTarget(S.lastBodyColumns) !== S.drawnColumns) {
    S.drawnColumns = stripTarget(S.lastBodyColumns)
    S.tabsDirty.add('main')
  }
}

export function tick($) {
  try {
    probeTick()
    guarded($, () => stepDown($))
    guarded($, () => step())
    guarded($, () => stepEvolution($))
    guarded($, () => stepHatch($))
    if (S.choosing && S.paneShown && S.welcomeStep === 'starter' && !anyPartner() && S.tick % WELCOME_FRAME_TICKS === 0) nextFrame($)
    if (S.choosing || S.oversleptAt !== null) guarded($, () => stepOverslept($))
    guarded($, () => stepOpen($))
    guarded($, () => stepTrainerWalk())
    guarded($, () => stepRocketMotto($))
    if (S.welcomeMotto || S.glitchUntil !== null) guarded($, () => stepWelcomeSecrets($))
    guarded($, () => stepCardGesture())
    guarded($, () => stepCardFlourish())
    guarded($, () => stepDexMove())
    guarded($, () => stepBattleBack($))
    guarded($, () => stepClients($))
    guarded($, () => stepWildPhase($))
    guarded($, () => stepDefense($))
    guarded($, () => stepCrewMons())
    guarded($, () => stepBuddies())
    guarded($, () => stepTrails())
    guarded($, () => stepBuddyVisits($))
    guarded($, () => stepTeamVisit())
    guarded($, () => stepVisit())
    guarded($, () => stepAnniversaries($))
    guarded($, () => stepElm($))
    guarded($, () => stepJohto($))
    if (orangeDue() && !reloadingNow()) single($, 'orange', () => stepOrange($))
    if (S.groveOver) single($, 'grove', () => stepGrove($))
    if (S.tick % MINUTE_TICKS === 0) single($, 'johtoIntro', () => stepJohtoIntro($))
    guarded($, () => stepAwayCatches($).catch((err) => logOnce($, err)))
    guarded($, () => stepHabitats($))
    guarded($, () => stepOwedItems($))
    // The Pokémon Center's helpers first, as theirs eases the others' rest, then the dig's, the
    // readers', the garden's, the incubator's helpers, and the couriers, as what may help changes
    // here, before the Ranch counts who's on it; a job shut holds none from the others; the
    // garden's visitor noted, and Shuckle's juice made
    if (S.tick % SETTLE_DIG_TICKS === 0) {
      guarded($, () => settleCenter())
      guarded($, () => settleDojo())
      guarded($, () => settleIce())
      guarded($, () => settleForge())
      if (ruinsOpen()) guarded($, () => settleDigHelper())
      else releaseDigHelper()
      guarded($, () => settleReaders())
      guarded($, () => settleGardenHelpers())
      guarded($, () => settleIncubatorHelpers())
      guarded($, () => settleCouriers())
      single($, 'gardenGuest', () => stepGardenGuest($))
      single($, 'shuckleJuice', () => stepShuckleJuice($))
    }
    guarded($, () => stepRanchTab($))
    guarded($, () => stepCozyRanch($))
    guarded($, () => stepEventDay($))
    guarded($, () => stepCall($))
    guarded($, () => stepLab())
    guarded($, () => stepRoomTab())
    if (S.tick % MINUTE_TICKS === 0) single($, 'alph', () => stepAlph($))
    guarded($, () => stepRuins())
    if (S.tick % MINUTE_TICKS === 0) single($, 'walls', () => stepWalls($))
    if (S.tick % MINUTE_TICKS === 0) single($, 'notebook', () => stepNotebook($))
    if (S.roomSnackDue) single($, 'roomSnack', () => eatRoomSnack($))
    // A buddy teleporting out of its row is drawn anew each tick till its ring has passed, let go
    // here, so a pane not drawing the rows meanwhile keeps none
    if (S.buddiesLeaving.length > 0) {
      S.buddiesLeaving = S.buddiesLeaving.filter((l) => S.tick - l.at < TELEPORT_TICKS)
      S.tabsDirty.add('main')
    }
    guarded($, () => stepWake($))
    guarded($, () => stepOwed($))
    guarded($, () => fitRows($))
    if (S.tick % STAT_REDRAW_TICKS === 0) single($, 'meters', () => resyncMeters($))
    if (S.tick % SYNC_TICKS === 0) single($, 'sessions', () => syncSessions($))
    if (S.tick % SYNC_TICKS === 0) single($, 'elsewhere', () => syncElsewhere($))
    if (S.tick % TIREDNESS_TICKS === 0) single($, 'tiredness', () => checkTiredness($))
    if (S.tick % PANE_REFRESH_TICKS === 0) single($, 'tabs', () => refreshTabs($))
    else if (S.tick % FRONTED_TICKS === 0) single($, 'tabs', () => drawFronted($))
    // What the tabs show changed, so they draw again, once a tick however often it changed
    guarded($, () => {
      if (S.paneVersion === S.drawnPaneVersion) return
      S.drawnPaneVersion = S.paneVersion
      S.tabsDirty.clear()
      $.ui.invalidate('ui.render')
    })
    // What only some tabs show changed, so those draw again, and the pane and the band
    if (S.tabsDirty.size > 0) guarded($, () => drawTabs($))
    // An event starting or ending, or turned off, retitles the mon's tab
    if (S.tick % PANE_REFRESH_TICKS === 0 && S.paneShown && paneTitle(S.nowMs) !== S.paneTitle) openPane($).catch((err) => logOnce($, err))
    if (S.tick % (EGG_SAVE_TICKS * (alone() ? ALONE_EGG_SAVES : 1)) === 0) single($, 'egg', () => saveEggSteps($))
    if (S.tick % PANE_REFRESH_TICKS === 0 && !S.choosing) single($, 'moon', () => noteFullMoon($, S.nowMs))
    if (S.tick % GARDEN_TICKS === GARDEN_AT && !S.choosing) single($, 'garden', () => tendGarden($))
    if (S.tick % RESEARCH_TICKS === RESEARCH_AT && !S.choosing) single($, 'research', () => settleResearch($))
    // A battle another session was fighting when it went: picked up once its mark goes stale
    if (S.tick % TRAINER_TICKS === 0 && resumeWaiting()) single($, 'resume', () => resumeBattle($))
    if (S.tick % TRAINER_TICKS === TRAINER_AT && !S.choosing)
      single($, 'trainer', () => steps($, () => checkTrainer($), () => tellGymOpen($), () => grantGymTms($), () => tellOutfits($), () => rateDex($), () => offerBuddy($), () => refreshLook($), () => tellRoomNews($), () => tipButtons($)))
    if (S.tick % AUTO_TICKS === 0) stepAuto($).catch((err) => logOnce($, err))
    if (S.tick % TRAINER_TICKS === 0 && S.cozy) single($, 'oakNews', () => retireOakNews($))
    saveProbe($).catch((err) => logOnce($, err))
    if (S.tick % PERF_REDRAW_TICKS === 0) guarded($, () => drawPerfDue(S.nowMs) && tabsChanged([SETTINGS_PANE_ID]))
    // A party mon at work on another tool redraws the Party tab's line of what it's at
    if (S.tick % SYNC_TICKS === 0 && S.openTabs.has(PARTY_PANE_ID)) guarded($, () => partyWork() !== S.partyWork && tabChangedAlone(PARTY_PANE_ID))
    if (S.tick % (SYNC_TICKS * (alone() ? ALONE_BUDDY_SYNCS : 1)) === 0) single($, 'buddies', () => syncBuddies($))
    if (S.tick % PARTY_SYNC_TICKS === 0) single($, 'party', () => syncParty($))
    if (S.tick % BACKUP_TICKS === BACKUP_AT) single($, 'backup', async () => (await backUpWhenDue($)) && tellLostSave($))
    if (S.tick % BACKUP_TICKS === BACKUP_AT && S.update.install && !S.choosing) single($, 'updates', () => lookForUpdate($))
    // The beat, the mark the other sessions see this one alive by, never waits on the neglect
    // checks after it, which run one at a time on their own
    if (S.tick % BEAT_TICKS === 0)
      single($, 'beat', () => steps($, () => beat($), () => single($, 'neglect', () => steps($, () => checkNeglect($), () => settleAway($)))))
    const terminalFrame = S.bandId !== null && S.bandSurface === 'terminal' && S.tick % frameTicks('terminal') === 0
    if (terminalFrame) guarded($, () => blitFrame($))
    if (terminalFrame && S.paneShown) for (const b of S.buddies) if (b.shown) guarded($, () => blitBuddy($, b))
    if (S.bandId !== null && S.bandSurface === 'desktop' && S.tick % frameTicks('desktop') === 0) guarded($, () => redrawSvg($))
  } catch (err) {
    logOnce($, err)
  }
}
