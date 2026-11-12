// The band's clock: every tick the scene steps on, and each job that runs now and then runs
// at its own cadence; a part that throws is logged, and the rest of the tick goes on

import { backUpWhenDue } from '../backups.js'
import { buddyRows, stepBuddies } from '../buddy.js'
import { TIREDNESS_TICKS } from '../fatigue.js'
import { bandRows, stripTarget } from '../layout.js'
import { step } from '../motion.js'
import { S } from '../state.js'
import { stepCrewMons } from '../team.js'
import { AUTO_TICKS, stepAuto } from './autopilot.js'
import { stepWildPhase } from './battling.js'
import { blitBuddy, blitFrame, frameTicks, nextFrame, redrawSvg } from './blitting.js'
import { syncBuddies } from './buddying.js'
import { stepAnniversaries } from './anniversary.js'
import { noteFullMoon } from './spawning.js'
import { offerBuddy } from './lore.js'
import { stepBuddyVisits } from './buddyvisits.js'
import { stepClients } from './buttons.js'
import { stepDefense } from './defending.js'
import { logOnce } from './errors.js'
import { stepEvolution } from './evolving.js'
import { GARDEN_TICKS, tendGarden } from './garden.js'
import { retireOakNews } from './guide.js'
import { grantGymTms, stepBattleBack, tellGymOpen } from './gyms.js'
import { checkTiredness, STAT_REDRAW_TICKS, stepOwed } from './growth.js'
import { EGG_SAVE_TICKS, saveEggSteps, stepHatch } from './hatching.js'
import { checkNeglect, settleAway, stepDown } from './health.js'
import { drawTabs, openPane, PANE_REFRESH_TICKS, paneTitle, PARTY_PANE_ID, refreshTabs, SETTINGS_PANE_ID, tabChangedAlone, tabsChanged } from './panes.js'
import { partyWork } from './partypane.js'
import { TICK_MS } from '../constants.js'
import { stepOpen } from './presents.js'
import { anyPartner } from './onboarding.js'
import { probeTick, saveProbe } from './probe.js'
import { drawPerfDue } from './drawperf.js'
import { stepTrainerWalk } from './trainerwalking.js'
import { stepRocketMotto } from './story.js'
import { syncElsewhere } from './elsewhere.js'
import { stepCardFlourish, stepCardGesture } from './cardpane.js'
import { tellOutfits } from './outfits.js'
import { refreshLook } from './looking.js'
import { rateDex } from './oakreports.js'
import { beat, BEAT_TICKS, PARTY_SYNC_TICKS, resyncMeters, stepWake, SYNC_TICKS, syncParty, syncSessions } from './sessions.js'
import { checkTrainer, TRAINER_TICKS } from './trainerlevel.js'

// How often the Settings tab's draw timings are drawn again, while a measure runs
const PERF_REDRAW_TICKS = 5000 / TICK_MS

// How often a session looks whether a backup is due, a long one backing up hourly
const BACKUP_TICKS = 60 * 1000 / TICK_MS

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

export function tick($) {
  try {
    probeTick()
    guarded($, () => stepDown($))
    step()
    guarded($, () => stepEvolution($))
    guarded($, () => stepHatch($))
    if (S.choosing && S.paneShown && S.welcomeStep === 'starter' && !anyPartner() && S.tick % WELCOME_FRAME_TICKS === 0) nextFrame($)
    guarded($, () => stepOpen($))
    guarded($, () => stepTrainerWalk())
    guarded($, () => stepRocketMotto($))
    guarded($, () => stepCardGesture())
    guarded($, () => stepCardFlourish())
    guarded($, () => stepBattleBack($))
    guarded($, () => stepClients($))
    guarded($, () => stepWildPhase($))
    guarded($, () => stepDefense($))
    guarded($, () => stepCrewMons())
    guarded($, () => stepBuddies())
    guarded($, () => stepBuddyVisits($))
    guarded($, () => stepAnniversaries($))
    guarded($, () => stepWake($))
    guarded($, () => stepOwed($))
    // The band grows and shrinks back around a Transform
    if (bandRows() !== S.drawnRows) {
      S.drawnRows = bandRows()
      $.ui.invalidate('ui.render')
    }
    // A buddy's row grows and shrinks back around a foe taller than the buddy
    if (S.buddies.some((b) => b.shown && buddyRows(b) !== b.drawnRows)) $.ui.invalidate('ui.render')
    // The strip grows and shrinks back around a wild mon's visit
    if (S.bandId !== null && stripTarget(S.lastBodyColumns) !== S.drawnColumns) {
      S.drawnColumns = stripTarget(S.lastBodyColumns)
      $.ui.invalidate('ui.render')
    }
    if (S.tick % STAT_REDRAW_TICKS === 0) resyncMeters($).catch((err) => logOnce($, err))
    if (S.tick % SYNC_TICKS === 0) syncSessions($).catch((err) => logOnce($, err))
    if (S.tick % SYNC_TICKS === 0) syncElsewhere($).catch((err) => logOnce($, err))
    if (S.tick % TIREDNESS_TICKS === 0) checkTiredness($).catch((err) => logOnce($, err))
    if (S.tick % PANE_REFRESH_TICKS === 0) refreshTabs($).catch((err) => logOnce($, err))
    // What the tabs show changed, so they draw again, once a tick however often it changed
    if (S.paneVersion !== S.drawnPaneVersion) {
      S.drawnPaneVersion = S.paneVersion
      S.tabsDirty.clear()
      $.ui.invalidate('ui.render')
    }
    // What only some tabs show changed, so those draw again, and the pane and the band
    if (S.tabsDirty.size > 0) drawTabs($)
    // An event starting or ending, or turned off, retitles the mon's tab
    if (S.tick % PANE_REFRESH_TICKS === 0 && S.paneShown && paneTitle(S.nowMs) !== S.paneTitle) openPane($).catch((err) => logOnce($, err))
    if (S.tick % EGG_SAVE_TICKS === 0) saveEggSteps($).catch((err) => logOnce($, err))
    if (S.tick % PANE_REFRESH_TICKS === 0 && !S.choosing) noteFullMoon($, S.nowMs).catch((err) => logOnce($, err))
    if (S.tick % GARDEN_TICKS === 0 && !S.choosing) tendGarden($).catch((err) => logOnce($, err))
    if (S.tick % TRAINER_TICKS === 0 && !S.choosing) checkTrainer($).then(() => tellGymOpen($)).then(() => grantGymTms($)).then(() => tellOutfits($)).then(() => rateDex($)).then(() => offerBuddy($)).then(() => refreshLook($)).catch((err) => logOnce($, err))
    if (S.tick % AUTO_TICKS === 0) stepAuto($).catch((err) => logOnce($, err))
    if (S.tick % TRAINER_TICKS === 0 && S.cozy) retireOakNews($).catch((err) => logOnce($, err))
    saveProbe($).catch((err) => logOnce($, err))
    if (S.tick % PERF_REDRAW_TICKS === 0 && drawPerfDue(S.nowMs)) tabsChanged([SETTINGS_PANE_ID])
    // A party mon at work on another tool redraws the Party tab's line of what it's at
    if (S.tick % SYNC_TICKS === 0 && S.openTabs.has(PARTY_PANE_ID) && partyWork() !== S.partyWork) tabChangedAlone(PARTY_PANE_ID)
    if (S.tick % SYNC_TICKS === 0) syncBuddies($).catch((err) => logOnce($, err))
    if (S.tick % PARTY_SYNC_TICKS === 0) syncParty($).catch((err) => logOnce($, err))
    if (S.tick % BACKUP_TICKS === 0) backUpWhenDue($).catch((err) => logOnce($, err))
    if (S.tick % BEAT_TICKS === 0) beat($).then(() => checkNeglect($)).then(() => settleAway($)).catch((err) => logOnce($, err))
    const terminalFrame = S.bandId !== null && S.bandSurface === 'terminal' && S.tick % frameTicks('terminal') === 0
    if (terminalFrame) blitFrame($)
    if (terminalFrame && S.paneShown) for (const b of S.buddies) if (b.shown) blitBuddy($, b)
    if (S.bandId !== null && S.bandSurface === 'desktop' && S.tick % frameTicks('desktop') === 0) redrawSvg($)
  } catch (err) {
    logOnce($, err)
  }
}
