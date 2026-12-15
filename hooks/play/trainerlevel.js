// The trainer's level in play: read as the save loads, counted again every TRAINER_TICKS and
// after each turn, and each level reached told once, as saved, the Eggs' with an Egg as a gift

import { TICK_MS } from '../constants.js'
import { catchesOf } from '../dex.js'
import { tierEgg } from '../egg.js'
import { goldSilver } from '../johto.js'
import { S } from '../state.js'
import { TRAINER_KEYS, trainerXp } from '../card.js'
import { allOpen, caughtWild, levelEarned, levelWords, opensAt, TOP_LEVEL, TRAINER_LEVELS } from '../trainerlevel.js'
import { markReached } from './archiving.js'
import { logOnce } from './errors.js'
import { cozyLevelsNews, cozyNews, keepNote, levelNews, oakTells, rewardsNews } from './guide.js'
import { givenEgg } from './hatching.js'
import { note } from './journaling.js'
import { applyMode } from './modes.js'
import { panesChanged, tabsChanged } from './panes.js'
import { toast } from './toasts.js'
import { callTrainerScene } from './trainerwalking.js'
import { claimedAsRead, claimOnce } from './saving.js'
import { markId } from './sessions.js'
import { inTerminal } from '../surface.js'
import { t } from '../i18n.js'
import { usualPace } from './spawning.js'
import { andList } from '../names.js'
import { SETTINGS_PANE_ID } from './paneids.js'
import { BAG_MOVED_KEY, CHALLENGES_TOLD_KEY, COZY_LEVELS_CLAIM_KEY, COZY_LEVELS_KEY, COZY_TOLD_KEY, DEBUG_KEY, DEX_KEY, LAB_TOLD_KEY, LAB_WORK_TOLD_KEY, LEVEL_CLAIM_KEY, OAK_NEWS_KEY, PHONE_TOLD_KEY, SHOW_ALL_KEY, TRAINER_LEVEL_KEY, WILD_CAUGHT_KEY, WILD_GATE_KEY } from '../storekeys.js'

export const TRAINER_TICKS = 30000 / TICK_MS

// The XP counted again, kept as S.trainerXp, and the level it earns
async function earnedNow($) {
  const save = Object.fromEntries(await Promise.all(TRAINER_KEYS.map(async (key) => [key, await $.store.get(key)])))
  S.trainerXp = trainerXp(save)
  return levelEarned(S.trainerXp, caughtWild(save))
}

// As the save loads: the level as saved, or for a save from before levels, its whole past
// counted and saved at once, telling nothing
export async function loadTrainer($) {
  S.showAll = (await $.store.get(SHOW_ALL_KEY)) === true
  await countOldCatches($).catch((err) => logOnce($, err))
  const saved = Number(await $.store.get(TRAINER_LEVEL_KEY)) || 0
  const earned = await earnedNow($)
  S.trainerLevel = Math.min(TOP_LEVEL, saved || earned)
  // A save that can't be written still starts, its level counted again next time
  if (saved !== S.trainerLevel) await $.store.set(TRAINER_LEVEL_KEY, S.trainerLevel).catch((err) => logOnce($, err))
  return saved > 0
}

// A save from before the first wild catch opened Lv. 2, as it first loads since, has its Pokédex
// counted once: a catch past its first mon's is taken as that catch. A save begun since counts
// nothing so, its starter's evolution or a gift opening no Lv. 2 of itself.
async function countOldCatches($) {
  if ((await $.store.get(WILD_GATE_KEY)) === true) return
  if (typeof (await $.store.get(WILD_CAUGHT_KEY)) !== 'number' && catchesOf(await $.store.get(DEX_KEY)) > 1) await $.store.set(WILD_CAUGHT_KEY, await $.clock.now())
  // Marked once counted, so a count that failed is tried again as the save next loads
  await $.store.set(WILD_GATE_KEY, true)
}

// The Bag opens at Lv. 5 now and the Journal at Lv. 7, once the other way round: a save whose
// level was saved between them as it first loads, its mode known, so hears from Professor Oak
// of its Bag and its Journal, once; one counting its level for the first time hears of nothing,
// as with every level
// The rematches and the Battle Tower came to Lv. 10 after it opened: a save there already, as it
// first loads after, hears of them once; one reaching it later hears with the level, as any
export async function tellChallenges($, levelWasSaved) {
  if (S.cozy || (await $.store.get(CHALLENGES_TOLD_KEY)) === true) return
  await $.store.set(CHALLENGES_TOLD_KEY, true)
  if (levelWasSaved && S.trainerLevel >= opensAt('tower')) await oakTells($, 'challenges')
}

// The phone came to Lv. 3 after it opened: a save there already, as it first loads after, hears of
// it once, Cozy mode's too, which has it; one reaching it later hears with the level
export async function tellPhone($, levelWasSaved) {
  if ((await $.store.get(PHONE_TOLD_KEY)) === true) return
  await $.store.set(PHONE_TOLD_KEY, true)
  if (levelWasSaved && S.trainerLevel !== null && S.trainerLevel >= opensAt('phone')) await oakTells($, 'phone')
}

// The Lab came to Lv. 4 after it opened: a save there already, as it first loads after, hears of it
// once; Cozy mode, which sets the Lab aside, leaves it to tell once Cozy ends. A save under Lv. 4
// hears of it with level 4's own word, and one whose level 4 word still waits hears it there, his
// notes keeping the Lab's own words, as that word's were kept before it came.
export async function tellLab($, levelWasSaved) {
  if ((await $.store.get(LAB_TOLD_KEY)) === true) return
  const before = S.trainerLevel === null || S.trainerLevel < opensAt('lab')
  const waiting = Array.isArray(await $.store.get(OAK_NEWS_KEY)) && (await $.store.get(OAK_NEWS_KEY)).includes(opensAt('lab'))
  if (waiting) await keepNote($, 'lab')
  if (before || waiting) return $.store.set(LAB_TOLD_KEY, true)
  if (S.cozy) return
  // Its level kept by Cozy mode is told with its own word as Cozy's levels are, the Lab with it
  if (cozyLevels(await $.store.get(COZY_LEVELS_KEY)).includes(opensAt('lab'))) return
  await $.store.set(LAB_TOLD_KEY, true)
  if (levelWasSaved) await oakTells($, 'lab')
}

// The Lab's work came after the Lab: a save past Lv. 4 already hears of it once, Cozy mode, which
// sets the Lab aside, leaving it till Cozy ends; one under Lv. 4, or whose level 4 word still waits,
// hears of it with that word
export async function tellLabWork($, levelWasSaved) {
  if ((await $.store.get(LAB_WORK_TOLD_KEY)) === true) return
  const before = S.trainerLevel === null || S.trainerLevel < opensAt('lab')
  const waiting = Array.isArray(await $.store.get(OAK_NEWS_KEY)) && (await $.store.get(OAK_NEWS_KEY)).includes(opensAt('lab'))
  if (before || waiting) return $.store.set(LAB_WORK_TOLD_KEY, true)
  if (S.cozy || cozyLevels(await $.store.get(COZY_LEVELS_KEY)).includes(opensAt('lab'))) return
  await $.store.set(LAB_WORK_TOLD_KEY, true)
  if (levelWasSaved) await oakTells($, 'labWork')
}

export async function tellBagMoved($, levelWasSaved) {
  // Cozy mode, which sets the Bag aside, leaves it to tell once Cozy ends
  if (S.cozy || (await $.store.get(BAG_MOVED_KEY)) === true) return
  await $.store.set(BAG_MOVED_KEY, true)
  if (levelWasSaved && S.trainerLevel >= opensAt('bag') && S.trainerLevel < opensAt('journal')) await oakTells($, 'moved')
}

// The XP counted again, and each level it reached since told: never lower than saved, so a
// mon released takes nothing back
let checks = Promise.resolve()
export function checkTrainer($) {
  const run = checks.then(() => checkNow($))
  checks = run.catch(() => null)
  return run
}
async function checkNow($) {
  await tellCozyLevels($)
  const was = S.trainerXp
  const earned = await earnedNow($)
  // The Settings tab tells the XP
  if (S.trainerXp !== was) tabsChanged([SETTINGS_PANE_ID])
  const saved = Math.min(TOP_LEVEL, Number(await $.store.get(TRAINER_LEVEL_KEY)) || S.trainerLevel || 1)
  const level = Math.max(saved, earned)
  const had = S.trainerLevel
  S.trainerLevel = level
  if (level === saved) {
    // Reached in another session, its unlocks and quests open here
    if (had && had < level) {
      await applyMode($)
      panesChanged()
    }
    return
  }
  await $.store.set(TRAINER_LEVEL_KEY, level)
  await markReached($, level).catch((err) => logOnce($, err))
  // Two sessions reaching it together tell it once, the level claimed for good
  if (await claimOnce($, LEVEL_CLAIM_KEY, (held) => Number.isFinite(held?.value) && held.value >= level, level)) await reachedAll($, saved, level)
  // Quests, set aside until their level, may be open now
  await applyMode($)
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The commands each level opens, named after its toast in a terminal, which has no tabs to open,
// but for the levels whose commands Professor Oak's word after it names, as Lv. 3's and 4's; none
// in Cozy mode for a level whose features it sets aside
const LEVEL_COMMANDS = {
  5: '/pokemon bag, /pokemon use',
  6: '/pokemon garden',
  7: '/pokemon journal',
}
const commandsOf = (level) => (!inTerminal() || !LEVEL_COMMANDS[level] || (S.cozy && !levelNews(level).some(cozyNews)) ? '' : ' ' + t('Try {commands}.', { commands: LEVEL_COMMANDS[level] }))

// The levels from past saved up to level told: each opening something as its own, and those
// bringing looks together, in one toast and one word from Professor Oak, Cozy mode's too
async function reachedAll($, saved, level) {
  const steps = TRAINER_LEVELS.filter((l) => l.level > saved && l.level <= level)
  for (const step of steps.filter((l) => !l.reward)) await reached($, step)
  const looks = steps.filter((l) => l.reward)
  if (looks.length === 0) return
  const top = looks.at(-1).level
  toast($, t('🎓 Trainer Lv. {level}! New for you: {rewards}.', { level: top, rewards: andList(looks.map(levelWords)) }))
  callTrainerScene('levelup')
  for (const step of looks) noteLevel($, step)
  await oakTells($, rewardsNews(looks[0].level, top))
}

// Cozy mode tells a level only for what it opens there, one that opens only what Cozy sets aside
// passing quietly, told once Cozy ends as the rest of it is
// With every feature open already, as Free mode's can have them, a level opens nothing new: it is
// told by its number alone, with no word from Professor Oak
async function reached($, step) {
  const told = !S.cozy || levelNews(step.level).some(cozyNews)
  if (told) {
    toast($, allOpen() ? t('🎓 Trainer Lv. {level}!', { level: step.level }) : t('🎓 Trainer Lv. {level}! Open now: {opens}.', { level: step.level, opens: levelWords(step) }) + commandsOf(step.level))
    callTrainerScene('levelup')
    noteLevel($, step)
  }
  if (!allOpen()) for (const news of levelNews(step.level)) await oakTells($, news)
  // Cozy mode keeps the level, for what it sets aside to be told once it ends, and whether it
  // was told meanwhile
  if (S.cozy) {
    const levels = cozyLevels(await $.store.get(COZY_LEVELS_KEY))
    const kept = await $.store.get(COZY_TOLD_KEY)
    // Those kept before COZY_TOLD_KEY was, judged as they were told then
    const before = Array.isArray(kept) ? cozyLevels(kept) : levels.filter(toldBeforePhone)
    await $.store.set(COZY_LEVELS_KEY, [...levels, step.level])
    await $.store.set(COZY_TOLD_KEY, [...before, ...(told ? [step.level] : [])])
  } else await giftEgg($, step)
}

// The level reached in the Journal, with what it opens, Cozy mode's words for it there
function noteLevel($, step) {
  note($, 'unlock', t('Trainer Lv. {level}: {opens}', { level: step.level, opens: t(S.cozy && step.cozy ? step.cozy : step.text) }))
}

// Eggs open with an uncommon one from Professor Oak, waiting in line while one is carried
async function giftEgg($, step) {
  if (!step.opens.includes('eggs')) return
  const dex = await $.store.get(DEX_KEY)
  await givenEgg($, tierEgg(dex && typeof dex === 'object' ? dex : {}, 'uncommon', Math.random, goldSilver()), t('Professor Oak sends you an Egg as a gift!'))
}

// The levels reached in Cozy mode, saved under COZY_LEVELS_KEY, tell what Cozy set aside once it
// ends: Oak's words Cozy mode has none of, the Journal's line of a level that opened nothing of
// Cozy's, and the Eggs' gift
// A save from before COZY_TOLD_KEY told a level in Cozy mode for news of it but the phone, which came
// after; the phone itself is told at load to a save past its level, Cozy's too
const PHONE_NEWS = 'unlock:phone'
const cozyLevels = (saved) => (Array.isArray(saved) ? saved.filter((level) => Number.isInteger(level)) : [])
const toldBeforePhone = (level) => levelNews(level).some((news) => cozyNews(news) && news !== PHONE_NEWS)
async function tellCozyLevels($) {
  if (S.cozy) return
  const raw = await $.store.get(COZY_LEVELS_KEY)
  const levels = cozyLevels(raw)
  // Of two sessions seeing Cozy mode end together, the one whose claim held with the levels as read tells them
  if (levels.length === 0 || !(await claimedAsRead($, COZY_LEVELS_CLAIM_KEY, COZY_LEVELS_KEY, raw))) return
  const kept = await $.store.get(COZY_TOLD_KEY)
  const told = Array.isArray(kept) ? cozyLevels(kept) : null
  // The Lab's level marked told first, so no load meanwhile tells it as one before it
  if (levels.includes(opensAt('lab'))) {
    await $.store.set(LAB_TOLD_KEY, true)
    await $.store.set(LAB_WORK_TOLD_KEY, true)
  }
  await $.store.delete(COZY_LEVELS_KEY)
  await $.store.delete(COZY_TOLD_KEY)
  const steps = TRAINER_LEVELS.filter((l) => levels.includes(l.level))
  const asides = steps.filter((l) => levelNews(l.level).some((n) => !cozyNews(n))).map((l) => l.level)
  // With every feature open already a level opened nothing to tell of, as reached() has it
  if (asides.length > 0 && !allOpen()) await oakTells($, cozyLevelsNews(asides))
  for (const step of steps) {
    if (!(told ? told.includes(step.level) : toldBeforePhone(step.level))) noteLevel($, step)
    await giftEgg($, step)
  }
}

// The first wild mon caught, which Lv. 2 waits for, kept with its time, and the level counted at
// once so Lv. 2 comes with the catch itself, and the encounters back at their usual pace
export async function wildCaughtNow($) {
  if (typeof (await $.store.get(WILD_CAUGHT_KEY)) === 'number') return
  await $.store.set(WILD_CAUGHT_KEY, S.nowMs)
  await usualPace($)
  await checkTrainer($)
}

// /pokemon trainerlevel <n>, with debug on: the Trainer level set as if reached, each level up
// to it told as it would be, its unlocks, Oak's word, and the Eggs' gift; a lower one taken back
// to, telling nothing, but never under what the save's XP counts
export async function trainerLevelCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const level = Number(typed)
  if (!Number.isInteger(level) || level < 1 || level > TOP_LEVEL) return { text: 'A Trainer level from 1 to ' + TOP_LEVEL + ', like /pokemon trainerlevel 5.' }
  // A level under what the save's XP counts would be counted straight back up, each level told
  // again, so it isn't set
  const earned = await earnedNow($)
  if (level < earned) return { text: 'Your save counts Trainer Lv. ' + earned + ' already' + (level === 1 ? ', a wild mon caught' : '') + ', so a lower level would come straight back.' }
  const saved = S.trainerLevel ?? 1
  S.trainerLevel = level
  await $.store.set(TRAINER_LEVEL_KEY, level)
  // The level claimed as set, so one taken back to is told again as it's reached once more
  await $.store.set(LEVEL_CLAIM_KEY, { value: level, by: await markId($) })
  await reachedAll($, saved, level)
  await applyMode($)
  panesChanged()
  $.ui.invalidate('ui.render')
  return { text: 'Trainer Lv. ' + level + ' set.' }
}
