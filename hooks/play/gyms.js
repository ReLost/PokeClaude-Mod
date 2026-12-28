// The gyms in play: a challenge you start, the leader's mons coming one after another as foes
// the mon on show fights with your work, a badge, an item, and Trainer XP for the win, and for
// a loss the mon left on 1 HP to try again. The battle runs on S.wild, marked gym. Once a
// region's eight badges are won, its Indigo Plateau's trainers are battled the same way, their
// run kept by play/league.js, and Red on Mt. Silver by play/red.js. Kanto's badges are kept
// under gyms, Johto's under johtoGyms.

import { gateOf, gateOpen } from '../gates.js'
import { oakExplains } from './lore.js'
import { buddyNamed, callBuddy } from '../buddy.js'
import { refusesBall, removeBuddies } from './buddying.js'
import { andList, displayName } from '../names.js'
import { DESKTOP_CELL_PX, TICK_MS } from '../constants.js'
import { cellsOf } from '../cells.js'
import { BADGE_SIZE, badgeSvg, bigLeaderSvg, LEADER_SIZE, leaderSvg } from '../gym-art.js'
import { bigNpcSvg, npcSvg } from '../npc-art.js'
import { edgeOf, foeFor, gymMatch, gymsIn, gymsOf, leagueIn, matchupWords, nextGym, regionOf, titled, tmItem, trainerHits, typeAdvice, typeWords, wonIn } from '../gyms.js'
import { RED } from '../gyms-johto.js'
import { departed } from '../johto.js'
import { focusOn } from '../focus.js'
import { withHp } from '../hp.js'
import { dropFor } from '../items.js'
import { battleFits, wildAt } from '../layout.js'
import { knowsMove, levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { MONS } from '../sprites.js'
import { partyList } from '../team.js'
import { inBox, isAway, isDown, isFainted, isGone, isHealing, isTuckedIn, stripTaken } from '../status.js'
import { isOpen } from '../trainerlevel.js'
import { fleeingWild, newWild } from '../wild.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { recordBattle } from './trophies.js'
import { battleToResume, dropBattle, keepBattle, resumeLater } from './battlesave.js'
import { claimed } from './saving.js'
import { badgeNews, oakTells } from './guide.js'
import { learnMove } from './growth.js'
import { dayMoment, note, tally } from './journaling.js'
import { endRun, isJohtoChampion, loadLeague, loadRoster, nextMember, rosterIn, runLine, runRegion, teamShortfall, winMember } from './league.js'
import { loadRed, redDue, redLine, winRed } from './red.js'
import { changeOrange, firstPartWords, loadOrange, orangeLines, startWords, trialFoe } from './islands.js'
import { doublePartner } from '../trials.js'
import { crewWon, islandsKnown, ticketKept } from '../orange.js'
import { ORANGE_HOME_NEWS } from './orangenews.js'
import { keepCaught } from './battling.js'
import { canDepart } from './departing.js'
import { panesChanged } from './panes.js'
import { markDex, saveRecords } from './saving.js'
import { speechBubble } from '../band.js'
import { JJ_MOTTO, RIVAL, trainerByKey } from '../story.js'
import { SPRITES } from '../frames.js'
import { stillSvg } from '../paint.js'
import { backTomorrow, loseStory, winStory } from './story.js'
import { showInstead } from './switching.js'
import { stepRoute } from './routing.js'
import { challengeLines, endTowerRun, winRematch, winTower } from './challenges.js'
import { smallToast, toast } from './toasts.js'
import { rowsOf } from '../sprites.js'
import { callTrainerScene } from './trainerwalking.js'
import { bySurface, inTerminal } from '../surface.js'
import { t, typeName } from '../i18n.js'
import { researchSaw } from '../research.js'
import { FRAME_ROWS } from '../clients.js'
import { BATTLE_CLAIM_KEY, BATTLE_ON_KEY, DEBUG_KEY, GYMS_KEY, GYM_OPEN_TOLD_KEY, JOHTO_GYMS_KEY, STORY_FIGHT_KEY } from '../storekeys.js'

// Who may tell more of a gym's shut door
const GATES_HINT = 'Professor Oak may know more.'

export const trainerOf = (wild) => trainerByKey(wild?.trainer?.key)

// Whether a trainer is one of the Indigo Plateau's, Kanto's or Johto's, rather than a gym's leader
const isLeague = (gym) => rosterIn(regionOf(gym)).includes(gym)
// One of the story's, your rival or Team Rocket
const isStory = (gym) => Boolean(gym.beat)
// A trainer battle as the trophy case counts it: the trainer, whether one of the Plateau's run,
// and for a rematch the trainer it is with
const battleOf = (gym) => ({ key: gym.key, league: isLeague(gym), rematch: gym.rematch ?? null })

// The region whose gyms the Gyms tab and /pokemon gyms show: Kanto's before setting off for Johto,
// and then Johto's till another is picked
export const gymRegion = () => (departed() ? (S.gymsView ?? 'johto') : 'kanto')

// The region whose gyms the journey works toward: Johto's once you set off for it
export const challengeRegion = () => (departed() ? 'johto' : 'kanto')

// The Gyms tab and /pokemon gyms turned to a region, kept for this session
export function viewGyms(region) {
  S.gymsView = region
  panesChanged()
}

// The trainer of a region to take on next: the next gym's leader, or with all eight badges the
// Plateau's
export const nextFoe = (region = gymRegion()) => nextGym(wonIn(region), region) ?? nextMember(region)
// The trainer Challenge and /pokemon gym face: Red, on a day he waits on Mt. Silver and a mon of
// yours is up to him, the leader of the trial on the Orange Island the journey is at unless a run of
// the Plateau is under way, or the next
const challengeFoe = (region) =>
  region === 'johto' && redDue() && topLevel() >= RED.opensAt ? RED : region === 'kanto' && !runRegion() && trialFoe() ? trialFoe() : nextFoe(region)

// The level of your best mon, which opens the gyms
export const topLevel = () => Math.max(0, ...Object.keys(S.stats).filter((name) => inBox(name) && !isGone(name)).map(levelOf))

// The mon on show as a leader's mons face it, they coming up to its level in Indigo League
export const fighter = () => ({ name: S.mon, level: levelOf(S.mon), scaled: S.difficulty === 'indigo' })

// The badges of both regions won, as last saved by any session, Kanto's given back
const GYMS_KEYS = { kanto: GYMS_KEY, johto: JOHTO_GYMS_KEY }
export async function loadGyms($) {
  S.gyms = gymsOf(await $.store.get(GYMS_KEY))
  S.johtoGyms = gymsOf(await $.store.get(JOHTO_GYMS_KEY), 'johto')
  await loadRed($)
  return S.gyms
}
// A region's badges saved as they now stand
async function saveGyms($, region, won) {
  if (region === 'johto') S.johtoGyms = won
  else S.gyms = won
  await $.store.set(GYMS_KEYS[region], won)
}

// The gym of a region you can take on now, or null: the next one, once your best mon reaches its
// level, with no foe here and your mon free to fight, and none while the other region's Plateau
// run is under way
export function challengeReady(region = gymRegion()) {
  if (runRegion() && runRegion() !== region) return null
  const gym = challengeFoe(region)
  if (S.cozy || !isOpen('gyms') || !gym || stripTaken() || S.evolving || S.choosing || isDown() || topLevel() < gym.opensAt || !gateOpen(gym) || runWaits(gym)) return null
  if (gym.orange && firstPartWords(gym)) return null
  return gym
}

// Whether the Plateau's run can't start yet, your team not ready for it
const runWaits = (gym) => isLeague(gym) && leagueIn(regionOf(gym)).next === 0 && teamShortfall(regionOf(gym)) !== null

// /pokemon gym and the Challenge button: the next gym's leader, or the Plateau's next trainer,
// sends out the first mon, of the region asked, as the Gyms tab's button asks the one it shows,
// or else of the one the journey works toward, as the toasts telling of it mean
export async function startGym($, asked = null) {
  await loadGyms($)
  await loadLeague($)
  await loadRoster($)
  const gym = challengeFoe(runRegion() ?? (departed() && asked ? asked : challengeRegion()))
  const league = isLeague(gym)
  if (topLevel() < gym.opensAt && gym.orange) return { text: t('{leader} takes on a trainer with a mon at Lv. {level} or more.', { leader: gym.leader, level: gym.opensAt }) }
  if (topLevel() < gym.opensAt) return { text: league ? t('The Elite Four wait at the Indigo Plateau until one of your mons reaches Lv. {level}.', { level: gym.opensAt }) : t("Leader {leader}'s gym opens once one of your mons reaches Lv. {level}.", { leader: gym.leader, level: gym.opensAt }) }
  if (!gateOpen(gym)) return { text: '🔒 ' + t(gateOf(gym).riddle) + ' ' + t(GATES_HINT) }
  // An Orange Crew trial's first part, or Luana's buddy, before its battle
  const first = gym.orange ? firstPartWords(gym) : null
  if (first) return { text: first }
  // A guest, shown in Free or Cozy mode, takes on no gym nor the Plateau: a mon of your box does
  if (!inBox(S.mon)) return cantBattle(gym.team)
  if (runWaits(gym)) return { text: t('The Elite Four face only a ready team.') + ' ' + teamShortfall(regionOf(gym)) + ' ' + t('/pokemon party add or remove <mon> changes the party.') }
  const why = cantBattle(gym.team)
  if (why) return why
  sendOut($, gym)
  if (gym.peak) return { text: t('You climb to the top of Mt. Silver. Red stands there, silent. {name} steps up.', { name: nameOf(S.mon) }) }
  if (gym.trophy) return { text: t('You face Drake at the Orange League on Pummelo Island! {name} steps up, your Party behind it.', { name: nameOf(S.mon) }) }
  if (gym.sea) return { text: t("You take Rudy's trial out on the water, on Lapras's back! {name} steps up.", { name: nameOf(S.mon) }) + startWords(gym) }
  if (gym.double) return { text: t("Luana's double battle! {name} and {buddy} step up together.", { name: nameOf(S.mon), buddy: nameOf(doublePartner()) }) + startWords(gym) }
  if (gym.orange) return { text: t("You take {leader}'s trial on {place}! {name} steps up.", { leader: gym.leader, place: gym.island, name: nameOf(S.mon) }) + startWords(gym) }
  if (league) return { text: t('You face {trainer} at the Indigo Plateau! {name} steps up.', { trainer: titled(gym), name: nameOf(S.mon) }) }
  return { text: t('You challenge Leader {leader} of the {type}-type gym! {name} steps up.', { leader: gym.leader, type: gym.type, name: nameOf(S.mon) }) }
}

// Why the mon on show can't take a trainer's team on now, as { text }, or null: a guest, as Free
// and Cozy mode show, another battle on, the mon asleep, down, or evolving, or a band too narrow
// for the team's mons
export function cantBattle(team) {
  if (!inBox(S.mon)) return { text: t("{name} is a guest, and a guest can't challenge a gym or the Indigo Plateau. Catch one of its kind first, or show a mon from your box.", { name: nameOf(S.mon) }) }
  if (stripTaken()) return { text: t('Finish the battle here first.') }
  if (isTuckedIn()) return { text: t('{name} is asleep.', { name: nameOf(S.mon) }) }
  if (isDown() || S.evolving) return { text: t("{name} can't battle right now.", { name: nameOf(S.mon) }) }
  if (!team.every(([mon]) => battleFits(mon, 'default'))) return { text: t('The band is too narrow for a gym battle. Widen it and try again.') }
  return null
}

// A trainer, a gym's, the Plateau's, the story's, a rematch's, or the Battle Tower's, sends out
// their first mon, and the battle is on
export function sendOut($, trainer) {
  // The mon on show and the buddies kept as the battle, or the run it begins, starts, any offer
  // of them back gone. A battle of the run kept goes on from its start; any other, a run left
  // between battles meanwhile, starts its own.
  const run = isLeague(trainer) ? 'league' : trainer.tower !== undefined ? 'tower' : null
  if (!S.battleBefore || run === null || S.battleBefore.run !== run) S.battleBefore = { mon: S.mon, buddies: S.buddies.map((b) => b.name), run }
  lineUp(trainer)
  S.backOffer = null
  S.wild = { ...newWild(foeFor(trainer, 0, fighter()), Math.floor(Math.random() * 0x7fffffff)), to: 'lead' }
  S.wanderTarget = null
  keepBattle($, trainer, 0).catch((err) => logOnce($, err))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// A trainer battle kept through a restart goes on: the trainer sends out the mon they had out,
// as battlesave.js keeps it, picked up by one session alone, the story's lock taken over; with
// its mon down, another on the strip, or a partner still to choose, tried again later
export async function resumeBattle($) {
  if (S.cozy || !isOpen('gyms') || S.wild?.trainer) return
  if (S.choosing || S.wild || !S.stats[S.mon] || isDown()) return resumeLater()
  const kept = await battleToResume($)
  if (!kept) return
  await loadRoster($)
  const trainer = kept.challenger?.key === kept.key ? kept.challenger : trainerByKey(kept.key)
  if (!trainer || kept.index >= trainer.team.length || !(await claimed($, BATTLE_CLAIM_KEY))) return
  // Something else on the strip meanwhile, or the mon down, as the reads above take a while
  if (S.wild?.trainer) return
  if (S.wild || isDown()) return resumeLater()
  if (kept.challenger) S.challenger = kept.challenger
  S.battleBefore = kept.before ?? { mon: S.mon, buddies: S.buddies.map((b) => b.name), run: null }
  lineUp(trainer)
  S.backOffer = null
  S.wild = { ...newWild(foeFor(trainer, kept.index, fighter()), Math.floor(Math.random() * 0x7fffffff)), to: 'lead' }
  S.wanderTarget = null
  await $.store.set(BATTLE_ON_KEY, { ...kept, at: S.nowMs })
  if (trainer.beat) await $.store.set(STORY_FIGHT_KEY, { beat: trainer.beat, by: kept.by, at: S.nowMs })
  toast($, t('{trainer}: the battle goes on.', { trainer: titled(trainer) }))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// What a mon that can't touch the leader's is told to do: switch, by the desktop's button, or in
// a terminal by the command naming the mon with the edge
const switchWords = () => {
  const pick = inTerminal() ? switchPick() : null
  return pick ? t('/pokemon {key} switches to {name}, who has the edge.', { key: pick, name: nameOf(pick) }) : t('Switch to another mon.')
}

// The leader's mon walks in: it stays until the battle ends, and is marked seen
export function gymArrived($) {
  const gym = trainerOf(S.wild)
  S.wild = { ...S.wild, leaveAt: Infinity }
  const { times, words } = edgeOf(S.mon, S.wild.mon)
  const edge = words ? ' ' + nameOf(S.mon) + ' ' + words + (times === 0 ? '! ' + switchWords() : times >= 2 ? '!' : '.') : ''
  toast($, t('{trainer} sent out {name} (Lv. {level})!', { trainer: titled(gym), name: displayName(S.wild.mon), level: S.wild.level }) + edge)
  markDex($, S.wild.key, { seen: S.nowMs }).catch((err) => logOnce($, err))
}

// A hit lands on the leader's mon, hp left after it; one no type of your mon's can touch says
// so once
export function gymHit($, hp) {
  if (S.wild.hits === Infinity && !S.wild.toldImmune) smallToast($, t('{words} {name}...', { words: matchupWords(0), name: displayName(S.wild.mon) }))
  S.wild = { ...S.wild, hp, hitAt: S.tick, toldImmune: true }
  if (hp === 0) trainerFoeDown($)
}

// The leader's mon is down: the next comes out, or the leader is beaten
function trainerFoeDown($) {
  const gym = trainerOf(S.wild)
  const next = S.wild.trainer.index + 1
  smallToast($, t("{trainer}'s {name} fainted!", { trainer: titled(gym), name: displayName(S.wild.mon) }))
  if (next < gym.team.length) {
    S.wild = { ...newWild(foeFor(gym, next, fighter()), Math.floor(Math.random() * 0x7fffffff)), to: 'lead' }
    keepBattle($, gym, next).catch((err) => logOnce($, err))
    return
  }
  dropBattle($, gym.key).catch((err) => logOnce($, err))
  recordBattle($, battleOf(gym), true).catch((err) => logOnce($, err))
  tally($, 'battlesWon')
  // A battle won, a task of the research of each mon of the team out
  for (const name of [S.mon, ...S.buddies.filter((b) => b.shown).map((b) => b.name)]) researchSaw(name, 'win')
  ;(gym.rematch ? winRematch($, gym) : gym.tower !== undefined ? winTower($, gym) : isStory(gym) ? winStory($, gym) : gym.peak ? winRed($, gym) : gym.orange ? winOrange($, gym) : isLeague(gym) ? winMember($, gym) : winGym($, gym)).catch((err) => logOnce($, err))
}

// A battle won or lost stays a moment over the scene: the leader saying their piece, and a
// badge won shining beside them
const MOMENT_TICKS = 8000 / TICK_MS
export const showMoment = (gym, won, ticks = MOMENT_TICKS) => (S.trainerMoment = { key: gym.key, won, until: S.tick + ticks })

// What a leader's win gives as named: a badge, or Drake's Winner's Trophy by its own name
export const prizeWords = (trainer) => (trainer.trophy ? t(trainer.badge) : t('{badge} Badge', { badge: trainer.badge }))

// A trial of the Orange Islands won, or Drake beaten: the badge or the trophy saved, said, and
// noted, a Rare Candy from the leader, and for the trophy Lapras joining you and Oak's word, the
// chapter over
async function winOrange($, gym) {
  S.wild = null
  showMoment(gym, true)
  const now = await $.clock.now()
  await loadOrange($)
  if (crewWon(gym.key)) {
    toast($, t('You beat {leader} again, but that trial was won already, in another session.', { leader: gym.leader }))
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  // Today's place kept first, so the journey leaves the island with the next day of work, as Oak
  // says, even for a win on a new day's first turn
  await stepRoute($, { quiet: true })
  // Read before the save, which ends the chapter, so Oak's word knows a ticket held from before
  const kept = ticketKept()
  // Luana's with the buddy that fought beside your mon, for Tracey's sketch of it
  const buddy = gym.double ? doublePartner() : null
  await changeOrange($, (orange) => ({ ...orange, crew: { ...orange.crew, [gym.key]: { at: now, mon: S.mon, ...(buddy ? { buddy } : {}) } } }))
  callBuddy('cheer')
  if (gym.trophy) {
    toast($, '🏆 ' + t("You beat Drake and won the Orange League! The Winner's Trophy is yours."))
    note($, 'gym', t("Won the Orange League with {name}: the Winner's Trophy", { name: nameOf(S.mon) }), S.mon)
  } else {
    toast($, t("You passed {leader}'s trial and earned the {badge} Badge!", { leader: gym.leader, badge: gym.badge }) + ' 🏅')
    note($, 'gym', t("Passed {leader}'s trial with {name}: the {badge} Badge", { leader: gym.leader, name: nameOf(S.mon), badge: gym.badge }), S.mon)
  }
  dayMoment($, gym.trophy ? 'title' : 'badge', gym.leader)
  await giveItem($, 'Rare Candy', t('from {leader}', { leader: gym.leader }))
  // Oak's word first, so it comes even if Lapras joining fails
  if (gym.trophy) {
    await oakTells($, ORANGE_HOME_NEWS + (kept ? ':kept' : ''))
    await laprasJoins($)
  }
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The young Lapras who carried you through the islands joins your Box, or with one of yours there
// already swims home; a guest's, a lost one's, or one run away making room for it as a catch does
const LAPRAS_LEVEL = 40
async function laprasJoins($) {
  if (inBox('lapras') && !isGone('lapras')) {
    toast($, t('The young Lapras who carried you swims home to its family. You promise to visit.'))
    return
  }
  const kept = await keepCaught($, { mon: 'lapras', key: 'lapras', variant: 'default', story: t('Your ferry through the Orange Islands'), level: LAPRAS_LEVEL })
  if (kept === 'known') return
  note($, 'gift', t('Lapras, your ferry through the Orange Islands'), 'lapras')
  toast($, t('The young Lapras who carried you through the islands wants to stay with you. It joined your box!'))
}

async function winGym($, gym) {
  S.wild = null
  showMoment(gym, true)
  const region = regionOf(gym)
  // Before anything is awaited, so the tick can't send the cheer off first; a badge won already
  // here has none
  if (!wonIn(region)[gym.key]) callTrainerScene('highfive')
  const now = await $.clock.now()
  await loadGyms($)
  const before = wonIn(region)
  if (before[gym.key]) {
    toast($, t('You beat Leader {leader} again, but the {badge} Badge was won already, in another session.', { leader: gym.leader, badge: gym.badge }))
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  const tm = canGiveTm(gym, S.mon)
  await saveGyms($, region, { ...before, [gym.key]: { at: now, mon: S.mon, tm } })
  const learned = tm ? await giveTm($, gym, S.mon) : null
  const tmWords = learned ? ' ' + t('With their TM, {learned}.', { learned }) + ' 💿' : tm ? '' : ' ' + t('Their TM waits for you until your Bag opens.')
  toast($, t('You beat Leader {leader} and earned the {badge} Badge!', { leader: gym.leader, badge: gym.badge }) + ' 🏅' + tmWords)
  // Oak's word on what the badge brings after the win itself
  await oakTells($, badgeNews(gym))
  callBuddy('cheer')
  note($, 'gym', t('Beat Leader {leader} with {name}: the {badge} Badge', { leader: gym.leader, name: nameOf(S.mon), badge: gym.badge }), S.mon)
  tally($, 'badges')
  dayMoment($, 'badge', gym.leader)
  await giveItem($, dropFor('gym', 'common', Math.random), t('from Leader {leader}', { leader: gym.leader }))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// Whether the mon can learn a gym's TM: in the box and not knowing its move yet
const canLearnTm = (gym, name) => Boolean(S.stats[name]) && !isGone(name) && !knowsMove(name, gym.tm.move)
// Whether a gym's TM can be given now: learned, or put in the Bag once it's open
const canGiveTm = (gym, name) => canLearnTm(gym, name) || isOpen('bag')

// A gym's TM: the mon that won it learns its move, or, knowing it already or gone from the
// box, the TM goes to the bag, told as any item found is. Answers the mon learning it, as
// "Dragonair learned Bide", or null.
async function giveTm($, gym, name) {
  const move = gym.tm.move
  if (canLearnTm(gym, name) && (await learnMove($, name, move, t("from Leader {leader}'s TM", { leader: gym.leader })))) return t('{name} learned {move}', { name: nameOf(name), move })
  if (!(await giveItem($, tmItem(gym), t('from Leader {leader}', { leader: gym.leader }), true))) await oweTm($, gym)
  return null
}

// A TM that went nowhere, its mon gone meanwhile and the Bag not open, owed again
async function oweTm($, gym) {
  await loadGyms($)
  const region = regionOf(gym)
  const won = wonIn(region)
  if (!won[gym.key]) return
  await saveGyms($, region, { ...won, [gym.key]: { ...won[gym.key], tm: false } })
}

// Badges won before the gyms gave TMs, or whose TM waited for the Bag, bring theirs once, each
// to the mon that won it, told in one toast
const owedTms = (region) => gymsIn(region).filter((g) => wonIn(region)[g.key] && !wonIn(region)[g.key].tm && canGiveTm(g, wonIn(region)[g.key].mon))
export async function grantGymTms($) {
  if (S.cozy || (owedTms('kanto').length === 0 && owedTms('johto').length === 0)) return
  await loadGyms($)
  const owed = [...owedTms('kanto'), ...owedTms('johto')]
  if (owed.length === 0) return
  const won = { ...S.gyms, ...S.johtoGyms }
  for (const region of ['kanto', 'johto']) {
    const theirs = owedTms(region)
    if (theirs.length > 0) await saveGyms($, region, { ...wonIn(region), ...Object.fromEntries(theirs.map((g) => [g.key, { ...wonIn(region)[g.key], tm: true }])) })
  }
  const learned = []
  for (const gym of owed) {
    const what = await giveTm($, gym, won[gym.key].mon)
    if (what) learned.push(what)
  }
  if (learned.length > 0) smallToast($, '💿 ' + t('Your badges brought their TMs: {learned}.', { learned: andList(learned) }))
  panesChanged()
}

// The mon fighting the leader is out of HP: it stays on 1, and the leader wins this time. At
// the Plateau the run starts again.
export async function loseGym($, name) {
  const gym = trainerOf(S.wild)
  // Drake faces your whole Party: your mon that can't fight on gives its place to the next of it
  const next = gym?.party && name === S.mon ? nextOfParty() : null
  if (next) return stepIn($, name, next)
  S.wild = fleeingWild(S.wild, wildAt())
  showMoment(gym, false)
  panesChanged()
  toast($, t("{name} can't fight on! {trainer} wins this time", { name: nameOf(name), trainer: titled(gym) }) + againWords(gym, t('. Rest up, then challenge the gym again.')))
  note($, 'gym', t('Lost to {trainer} with {name}', { trainer: titled(gym), name: nameOf(name) }), name)
  if (gym.badge || gym.trophy || isLeague(gym)) dayMoment($, 'lost', gym.leader)
  S.stats[name] = withHp(name, 1)
  await saveRecords($, [name])
  await closeLost($, gym, true)
}

// The side you field against Drake, fixed as his battle starts or goes on after a restart: the mon
// on show and the Party after it, buddies walking beside left out, six at most, none fallen yet
const SIX = 6
function lineUp(trainer) {
  S.partyFallen = []
  S.partyRoster = trainer.party ? [S.mon, ...partyList().filter((mon) => mon !== S.mon && !S.buddies.some((b) => b.name === mon))].slice(0, SIX) : []
}
// Those of the side still to step in: fit to fight, neither on show nor fallen in this battle
const partyFighters = () => S.partyRoster.filter((mon) => mon !== S.mon && !S.partyFallen.includes(mon) && switchable(mon))
// Your side against Drake as balls: full for the mon on show and those still to step in, empty for
// the rest
const partyBalls = () => t('yours') + ' ' + S.partyRoster.map((mon) => (mon === S.mon || partyFighters().includes(mon) ? '●' : '○')).join(' ')
// The next of your side to face Drake, or null
const nextOfParty = () => partyFighters()[0] ?? null
// Your mon that can't fight on against Drake stays at 1 HP and gives its place to the next of your
// side, told; a wilful Pikachu that won't go back in its ball walks beside as a buddy, said too
async function stepIn($, name, next) {
  S.stats[name] = withHp(name, 1)
  await saveRecords($, [name])
  S.partyFallen = [...new Set([...S.partyFallen, name])]
  toast($, t("{name} can't fight on! {next} steps in.", { name: nameOf(name), next: nameOf(next) }))
  // A buddy stepping in is no longer a buddy, as a switch has it
  if (buddyNamed(next)) await removeBuddies($, [next])
  const refused = await showInstead($, next)
  if (refused) toast($, refused)
  gymSwitched()
  panesChanged()
  $.ui.invalidate('ui.render')
}

// What follows a battle lost, given up, or ended: the Plateau's run starts over, and one of
// the story's comes back, Team Rocket stealing on a loss beaten
async function closeLost($, gym, beaten) {
  await dropBattle($, gym.key).catch((err) => logOnce($, err))
  // A battle lost ends the run of wins; one given up or ended counts neither way
  if (beaten) {
    await recordBattle($, battleOf(gym), false).catch((err) => logOnce($, err))
    tally($, 'battlesLost')
  }
  if (isLeague(gym)) await endRun($, gym)
  if (isStory(gym)) await loseStory($, gym, beaten)
  if (gym.tower !== undefined) await endTowerRun($, gym)
}
// The words after a battle lost, given up, or ended, a gym's own given
const againWords = (gym, gymWords) =>
  gym.rematch
    ? t('. Try the rematch again any time today.')
    : gym.tower !== undefined
      ? t('. Your Battle Tower streak ends at {n}.', { n: gym.tower })
      : isStory(gym)
        ? '.' + backTomorrow(gym)
        : isLeague(gym)
          ? t(', and the run starts again from {trainer}.', { trainer: titled(rosterIn(regionOf(gym))[0]) })
          : gym.peak
            ? t('. Red waits on Mt. Silver: face him again any time today.')
            : gym.trophy
              ? t('. Rest up, then face him again: the journey waits on the island till you win the Orange League.')
              : gym.orange
                ? t('. Rest up, then take the trial again: the journey waits on the island till you win it.')
              : gymWords

// A mon of your Party that would wear the leader's mon standing out in clearly fewer hits than
// the one on show, by SWITCH_GAIN or more, the best such one, or null. The band and the pane
// ask each frame, so the pick is kept for a second while the foe and your mon stay the same.
const SWITCH_GAIN = 0.75
const SWITCH_KEPT_TICKS = 1000 / TICK_MS
let switchKept = { key: null, pick: null }
export function switchPick() {
  if (!S.wild?.trainer || S.wild.phase === 'fleeing') return null
  const key = [S.wild.mon, S.wild.level, S.mon, Math.floor(S.tick / SWITCH_KEPT_TICKS)].join(' ')
  if (switchKept.key !== key) switchKept = { key, pick: bestSwitch() }
  return switchKept.pick
}
// A mon of your box fit to step in: not gone, fainted, or healing
export const switchable = (name) => MONS.includes(name) && inBox(name) && !isGone(name) && !isFainted(name) && !isHealing(name) && !isAway(name)
function bestSwitch() {
  const able = (name) => name !== S.mon && switchable(name)
  const hitsBy = (name) => trainerHits(trainerOf(S.wild), S.wild.mon, S.wild.level, { name, level: levelOf(name) })
  const ranked = partyList()
    .filter(able)
    .map((name) => ({ name, level: levelOf(name), hits: hitsBy(name) }))
    .sort((a, b) => a.hits - b.hits || b.level - a.level)
  const best = ranked[0]
  return best && best.hits < hitsBy(S.mon) * SWITCH_GAIN ? best.name : null
}

// /pokemon switchrow [pictures|off], while debug is on: a trainer's battle in the pane shows the
// Party's row of buttons where its pictures would have room too, or with pictures its pictures
// where they have none, the scene squeezed, for this session, nothing saved
const SWITCH_PREVIEWS = {
  '': ['row', "A trainer's battle shows the Party's row of buttons in the pane now, room for the pictures or not; /pokemon story jj brings one. /pokemon switchrow off ends it."],
  pictures: ['pictures', "A trainer's battle shows the Party's pictures in the pane now, room or not, the rest squeezed if need be; /pokemon story jj brings one. /pokemon switchrow off ends it."],
  off: [null, "The Party's pictures and its row are back to the room the pane has."],
}
export async function switchRowCommand($, rest) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  if (!Object.hasOwn(SWITCH_PREVIEWS, rest)) return { text: '/pokemon switchrow shows the row, switchrow pictures the pictures, and switchrow off neither.' }
  const [preview, words] = SWITCH_PREVIEWS[rest]
  S.switchRowPreview = preview
  // The room is decided again, with the row or the pictures
  S.trainerRowFor = null
  panesChanged()
  return { text: words }
}

// A trainer's battle over, and the run it was of, the Plateau's or the Battle Tower's, with
// another mon on show than as it began, or a buddy lost to stepping in: those offered back, by a
// button under the scene for BACK_OFFER_MS, or in a terminal by a toast naming their commands
const BACK_OFFER_MS = 10 * 60 * 1000
const runGoesOn = (run) => (run === 'league' ? runRegion() !== null : run === 'tower' ? Boolean(S.tower.run) : false)
// What of a battle's start is missing now and fit to come back: the mon on show, or null, and
// the buddies, one shown in its place back as a buddy once the mon is; the welcome's Pikachu on
// show walks out by itself as the mon comes back, so it isn't asked for
const missing = ({ mon, buddies }) => {
  const back = mon !== S.mon && switchable(mon) ? mon : null
  const walksBack = (name) => back !== null && name === S.mon && refusesBall(name)
  return { mon: back, buddies: buddies.filter((name) => !buddyNamed(name) && switchable(name) && (name !== S.mon || back !== null) && !walksBack(name)) }
}
export function stepBattleBack($) {
  const before = S.battleBefore
  if (!before || S.wild?.trainer || runGoesOn(before.run)) return
  S.battleBefore = null
  const { mon, buddies } = missing(before)
  if (!mon && buddies.length === 0) return
  if (inTerminal()) {
    const commands = [...(mon ? ['/pokemon ' + mon] : []), ...buddies.map((name) => '/pokemon buddy ' + name)]
    toast($, t('The battle is over: {commands} brings back your team as it began.', { commands: andList(commands) }))
    return
  }
  S.backOffer = { mon, buddies, until: S.nowMs + BACK_OFFER_MS }
  panesChanged()
}
// What's offered back now, { mon, buddies }, or null once taken, waved off, out of time, or not
// fit to come back
export function backOffered() {
  const offer = S.backOffer
  if (!offer || S.nowMs >= offer.until) return null
  const now = missing({ mon: offer.mon ?? S.mon, buddies: offer.buddies })
  return now.mon || now.buddies.length > 0 ? now : null
}
// Its button, named for the mon on show it brings back, or else the buddies, and a ✕
export function backButtons(compact) {
  const back = backOffered()
  if (!back) return []
  const names = back.buddies.map(nameOf)
  const label = back.mon
    ? compact ? '↩ ' + nameOf(back.mon) : t('↩ Back to {name}', { name: nameOf(back.mon) })
    : compact ? '↩ ' + names[0] : names.length === 1 ? t('↩ {name} back as a buddy', { name: names[0] }) : t('↩ {names} back as buddies', { names: andList(names) })
  return [{ key: 'gym-back', label, variant: 'primary' }, { key: 'gym-back-no', label: '✕' }]
}
// A press of it: the mon on show back, then the buddies, each by its command, told together; a
// mon that can't come back leaves the buddies as they are, one of them still on show
export async function bringBack(command) {
  const back = backOffered()
  S.backOffer = null
  if (!back) return ''
  const said = []
  if (back.mon) said.push((await command(back.mon)).text)
  if (back.mon && S.mon !== back.mon) return said.join(' ')
  for (const name of back.buddies) said.push((await command('buddy ' + name)).text)
  return said.join(' ')
}

// The mon on show changed mid-battle: the leader's mon standing takes hits as the new one
// deals them, its level as it came out
export function gymSwitched() {
  if (S.wild?.trainer) S.wild = { ...S.wild, hits: trainerHits(trainerOf(S.wild), S.wild.mon, S.wild.level, { name: S.mon, level: levelOf(S.mon) }), toldImmune: false }
}

// /pokemon run in a trainer's battle gives it up, at the Plateau the run with it
export async function forfeitGym($) {
  const gym = trainerOf(S.wild)
  S.wild = fleeingWild(S.wild, wildAt())
  panesChanged()
  await closeLost($, gym, false)
  return { text: t('You forfeit the battle with {trainer}', { trainer: titled(gym) }) + againWords(gym, t('. Challenge the gym again any time.')) }
}

// The mon on show can't fight on, fainted or gone to the Pokémon Center, so the battle ends,
// as a forfeit does
export function endTrainerBattle($) {
  const gym = trainerOf(S.wild)
  S.wild = fleeingWild(S.wild, wildAt())
  panesChanged()
  smallToast($, t("The battle with {trainer} ends: {name} can't fight on", { trainer: titled(gym), name: nameOf(S.mon) }) + againWords(gym, t('. Challenge the gym again any time.')))
  closeLost($, gym, false).catch((err) => logOnce($, err))
}

// In a gym battle the pane shows the leader over the scene: their picture, their name, and a
// ball for each of their mons, filled for one still standing and empty for one down. For a
// moment after it, the leader says their piece, and a badge won shines beside them. The
// band, sharing its row with the scene and the Egg, has them compact: a few words that keep
// their width rather than wrap a letter a line.
export const LEADER_ROWS = 3
const LEADER_PX = 2
const BADGE_PX = 3
// Your rival dropping by with his letter: his picture over the scene, an envelope beside him,
// and the letter in his speech bubble for LETTER_TICKS, said as a beat of Jessie and James's
// motto is, unless a battle or a trainer's piece is on then
const LETTER_MS = 12000
export function rivalDropsBy(says) {
  // Someone else over now, or a focus the pane keeps quiet: the letter is in the Journal
  // either way, so he waits rather than cutting in
  if (visitBusy() || focusOn()) return
  visitScene({ ...RIVAL, key: 'rival-letter', team: [] }, [{ portraits: RIVAL.portraits, prop: '✉️', says, ms: LETTER_MS }])
}
// Someone dropping by over the scene: the trainer, as titled names them, and their lines one
// after another, each { portraits, prop, mon, says, npc, ms }: their pictures, drawn from
// npc-art.js with npc, a prop or a mon beside them, what they say, and for how long
export function visitScene(trainer, lines) {
  S.letterVisit = { trainer, lines, start: S.tick }
}
// Whether someone is over now, so a second visit waits rather than cutting the first short
export const visitBusy = () => Boolean(S.letterVisit && visitLine(S.letterVisit))
// A visit whose lines are all said is let go, each tick
export function stepVisit() {
  if (S.letterVisit && !visitLine(S.letterVisit)) S.letterVisit = null
}
// The visit's line on now, or null once it's over
function visitLine(visit) {
  let left = (S.tick - visit.start) * TICK_MS
  for (const line of visit.lines) {
    if (left < line.ms) return line
    left -= line.ms
  }
  return null
}
// A picture of someone shown, small or big: a trainer's from gym-art.js, a visitor's from npc-art.js
const portraitSvg = (shown, key, big) => (shown.motto?.npc ? (big ? bigNpcSvg : npcSvg) : big ? bigLeaderSvg : leaderSvg)(key)

// The leader to show now, as { trainer, fighting, moment, balls }, or null: the one you battle, or
// for a moment after it the one you beat or lost to, or your rival with his letter
function shownLeader() {
  const fighting = S.wild?.trainer && S.wild.phase !== 'fleeing'
  // Jessie and James's motto before their battle, its beat on now
  const mottoBeat = !fighting && S.rocketMotto?.beat ? S.rocketMotto.beat : null
  const moment = !fighting && !mottoBeat && S.trainerMoment && S.tick < S.trainerMoment.until ? S.trainerMoment : null
  const line = !fighting && !mottoBeat && !moment && S.letterVisit ? visitLine(S.letterVisit) : null
  const visit = line ? S.letterVisit : null
  // A visit's line is drawn as a beat of the motto: pictures, a prop or a mon, and the words
  const motto = mottoBeat ?? line
  const trainer = fighting ? trainerOf(S.wild) : mottoBeat ? S.rocketMotto.trainer : moment ? trainerByKey(moment.key) : visit ? visit.trainer : null
  if (!trainer) return null
  const balls = fighting ? trainer.team.map((_, i) => (i < S.wild.trainer.index ? '○' : '●')).join(' ') : ''
  // At the Plateau, which of the run's trainers this is, like 2/5
  const roster = rosterIn(regionOf(trainer))
  const step = fighting && isLeague(trainer) ? roster.indexOf(trainer) + 1 + '/' + roster.length : fighting && isStory(trainer) ? storyStep(trainer) : fighting && trainer.party ? partyBalls() : null
  return { trainer, fighting, moment, balls, step, motto }
}

// The pictures of the trainer shown, by key: who stands there for a beat of the motto, or theirs
const portraitsOf = ({ trainer, motto }) => motto?.portraits ?? trainer.portraits ?? [trainer.key]
// What a beat of the motto has beside its pictures, James's rose
const propOf = ({ motto }, Text) => (motto?.prop ? [Text({ children: [motto.prop] })] : [])
// Meowth popping up for the motto's last beat, its pixels px across
const beatMonOf = ({ motto }) => motto?.mon ?? (motto?.meowth ? 'meowth' : null)
const beatMonSvg = (shown, Svg, px) => {
  const mon = beatMonOf(shown)
  return mon ? [Svg({ source: stillSvg(mon, 'default'), alt: displayName(mon), width: SPRITES[mon].width * px, height: SPRITES[mon].height * px })] : []
}
// A visit's lines, each sized for, as one is told after another; none with no visit on
const visitLines = () => S.letterVisit?.lines ?? []
// The pictures a line or a beat shows: its people, and a mon popping up beside them
const linePictures = (line) => (line.portraits?.length ?? 1) + (line.mon || line.meowth ? 1 : 0)
// The most pictures the trainer's row shows at once, Meowth among them
const mostPortraits = (trainer) => (trainer.beat === 'jj' ? Math.max(...JJ_MOTTO.map((b) => b.portraits.length + (b.meowth ? 1 : 0))) : (trainer.portraits ?? [trainer.key]).length)

// The leader's type in words beside their balls, none for one of the story's
const kindWords = (trainer) => (isStory(trainer) ? '' : '  ' + typeWords(trainer))
// Which of a story beat's trainers this is, like 2/3, for a beat of more than one
function storyStep(trainer) {
  const trainers = S.storyBeats.find((beat) => beat.key === trainer.beat)?.trainers ?? []
  return trainers.length > 1 ? trainers.findIndex((t) => t.key === trainer.key) + 1 + '/' + trainers.length : null
}

export function trainerStripRow({ Box, Svg, Text }, compact = false) {
  const shown = shownLeader()
  if (!shown) return []
  const { trainer, fighting, moment, balls, step, motto } = shown
  const [width, height] = LEADER_SIZE
  const words = motto
    ? t(motto.says)
    : compact
      ? fighting ? balls : moment.won ? (trainer.badge ? prizeWords(trainer) + '!' : t('beaten!')) : t('wins this time')
      : fighting ? balls + kindWords(trainer) + (step ? '  · ' + step : '') : t(moment.won ? trainer.beaten : trainer.wins)
  // Once the battle is over, and through a motto, what the leader says in a speech bubble
  // The band's narrow row cuts a line of the motto short, as it has no room to wrap it
  const said = [fighting || compact ? Text({ dimColor: Boolean(fighting), ...(motto ? { wrap: 'truncate-end' } : {}), children: [words] }) : speechBubble({ Box, Text }, words)]
  const badge = moment?.won && trainer.badge ? [Svg({ source: badgeSvg(trainer.key), alt: prizeWords(trainer), width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX }), Text({ children: ['✨'] })] : []
  return [
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      paddingLeft: compact ? 1 : 2,
      flexShrink: 0,
      children: [
        ...portraitsOf(shown).map((key) => Svg({ source: portraitSvg(shown, key, false), alt: titled(trainer), width: width * LEADER_PX, height: height * LEADER_PX })),
        ...propOf(shown, Text),
        ...beatMonSvg(shown, Svg, LEADER_PX / 2),
        Box({ flexDirection: 'column', ...(compact && !motto ? { flexShrink: 0 } : { flexShrink: 1, minWidth: 0 }), children: [Text({ bold: true, children: [compact ? shortName(trainer) + (step ? ' ' + step : '') : titled(trainer)] }), ...said] }),
        ...badge,
      ],
    }),
  ]
}

const TRAINER_PX = 5
const NARROW_TRAINER_PX = 3
const trainerPx = () => (S.narrow ? NARROW_TRAINER_PX : TRAINER_PX)
// The columns a picture in the big row takes, and the rows the row takes besides the words in
// its speech bubble: the name, the bubble's frame, the balls, and the buttons, framed
const PORTRAIT_COLUMNS = 8
const TRAINER_ROW_FIXED = 7

// What the trainer says: a beat of their motto, their opening words through the battle, their
// last after it
const trainerWords = ({ trainer, fighting, moment, motto }) => t(motto ? motto.says : fighting ? trainer.says : moment.won ? trainer.beaten : trainer.wins)

// The trainer shown, by key, fighting or just done, or null with none
export const shownTrainerKey = () => shownLeader()?.trainer.key ?? null

// The rows the shown trainer's big row takes, columns wide: the bubble's words wrap in what the
// pictures leave
export function trainerRowRows(columns) {
  const shown = shownLeader()
  const portraits = Math.max(mostPortraits(shown.trainer), ...visitLines().map(linePictures))
  const room = Math.max(10, columns - 8 - Math.ceil((portraits * PORTRAIT_COLUMNS * trainerPx()) / TRAINER_PX))
  const motto = shown.trainer.beat === 'jj' ? JJ_MOTTO.map((beat) => beat.says) : visitLines().length > 0 ? visitLines().map((line) => line.says) : shown.motto ? [shown.motto.says] : []
  const longest = Math.max(...[shown.trainer.says, shown.trainer.beaten, shown.trainer.wins, ...motto].map((words) => (words ? t(words).length : 0)))
  return TRAINER_ROW_FIXED + Math.ceil(longest / room) + (isLeague(shown.trainer) ? FRAME_ROWS + 1 : 0)
}

// The scene's rows with the shown trainer's tallest mon out, as the battle goes on
export function trainerTeamRows() {
  const shown = shownLeader()
  return shown && shown.trainer.team.length > 0 ? Math.max(...shown.trainer.team.map(([mon]) => rowsOf(mon))) : 0
}

// The trainer in a row of their own under the scene, when the pane has room for it, as an
// errand's person is: their bigger picture, their name and which of a run they are, what they
// say in a speech bubble, their opening words through the battle and their last after it, the
// balls of their team left under it, and the buttons given
// A trainer as the narrow row names them: by name, a grunt, who has none, by the role
const shortName = (gym) => (gym.leader === 'Grunt' ? t('Grunt') : gym.leader)

export function trainerBigRow({ Box, Svg, Text }, buttons) {
  // The battle may have ended while the pane read the bag
  const shown = shownLeader()
  if (!shown) return []
  const { trainer, fighting, moment, balls, step } = shown
  const [width, height] = LEADER_SIZE
  const words = trainerWords(shown)
  const badge = moment?.won && trainer.badge ? [Svg({ source: badgeSvg(trainer.key), alt: prizeWords(trainer), width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX })] : []
  const lines = [
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Text({ bold: true, children: [titled(trainer) + (step ? '  · ' + step : '')] }), ...badge] }),
    ...(words ? [speechBubble({ Box, Text }, words)] : []),
    ...(fighting ? [Text({ dimColor: true, children: [balls + kindWords(trainer)] })] : []),
    ...buttons,
  ]
  return [
    Box({
      key: 'trainer-row',
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 1,
      paddingLeft: 2,
      children: [
        ...portraitsOf(shown).map((key) => Svg({ source: portraitSvg(shown, key, true), alt: titled(trainer), width: width * trainerPx(), height: height * trainerPx() })),
        ...propOf(shown, Text),
        ...beatMonSvg(shown, Svg, trainerPx()),
        Box({ flexDirection: 'column', paddingLeft: 1, flexShrink: 1, minWidth: 0, children: lines }),
      ],
    }),
  ]
}

// The rows the small row of the leader takes in a pane so many columns wide: their name, and
// through a moment or a visit the speech bubble's frame and its words as they wrap beside the
// pictures, at least LEADER_ROWS
export function leaderStripRows(columns) {
  const shown = shownLeader()
  if (!shown || shown.fighting) return LEADER_ROWS
  // A visit's lines, while the motto or a moment, shown before it, isn't on
  const visiting = !S.rocketMotto?.beat && !shown.moment ? visitLines() : []
  const pictures = Math.max(mostPortraits(shown.trainer), ...visiting.map(linePictures))
  // Each picture and its gap, a prop, and a badge won with its ✨ beside the words
  const beside = pictures * (Math.ceil((LEADER_SIZE[0] * LEADER_PX) / DESKTOP_CELL_PX) + 1) + PROP_COLUMNS + (shown.moment?.won && shown.trainer.badge ? BADGE_COLUMNS : 0)
  const room = Math.max(10, columns - 8 - beside)
  // Sized for the longest it says, a visit's lines and the motto's beats, so it holds still
  const said = visiting.length > 0 ? visiting.map((line) => line.says) : shown.trainer.beat === 'jj' && shown.motto ? JJ_MOTTO.map((beat) => beat.says) : [shown.motto ? shown.motto.says : shown.moment.won ? shown.trainer.beaten : shown.trainer.wins]
  const longest = Math.max(...said.map((words) => cellsOf(t(words))))
  // A line wraps at a word, so a little short of the room
  return Math.max(LEADER_ROWS, 3 + Math.ceil(longest / Math.max(1, room - WRAP_SLACK)))
}
const PROP_COLUMNS = 3
const BADGE_COLUMNS = 8
const WRAP_SLACK = 4

// The terminal, with no pictures beside the scene, has the leader in a line of words over it,
// whole, as a visit's lines are told there alone
function leaderLineParts() {
  const shown = shownLeader()
  if (!shown) return null
  const { trainer, fighting, moment, balls, step, motto } = shown
  const words = motto ? t(motto.says) : fighting ? balls + kindWords(trainer) + (step ? '  · ' + step : '') : !moment.won ? t('wins this time') : trainer.trophy ? t("the Winner's Trophy is yours!") + ' 🏆' : trainer.badge ? t('the {badge} Badge is yours!', { badge: trainer.badge }) + ' 🏅' : t('beaten!') + ' 🏆'
  return { title: '🏟 ' + titled(trainer), words }
}
export function gymLeaderLine({ Box, Text }) {
  const line = leaderLineParts()
  if (!line) return []
  return [Box({ paddingLeft: 2, children: [Text({ children: [Text({ bold: true, children: [line.title] }), '  ' + line.words] })] })]
}
// The rows that line wraps into in a pane so many columns wide, past its indent
export function gymLeaderRows(columns) {
  const line = leaderLineParts()
  return line ? Math.max(1, Math.ceil(cellsOf(line.title + '  ' + line.words) / Math.max(1, columns - 2 - WRAP_SLACK))) : 1
}

// Once a gym opens, as one of your mons reaches its level, it's told once, saved so no
// session tells it again, as the Challenge button waits in the Gyms tab: Kanto's, and once you
// set off, Johto's
export async function tellGymOpen($) {
  const region = challengeRegion()
  const gym = nextFoe(region)
  if (S.cozy || !isOpen('gyms') || !gym || topLevel() < gym.opensAt) return
  // Strong enough, but the way still shut: Professor Oak says what opens it, once a save
  if (!gateOpen(gym)) return oakExplains($, 'gate:' + gym.key)
  if ((await $.store.get(GYM_OPEN_TOLD_KEY)) === gym.key) return
  // The Plateau is told once as it opens, not for each trainer of a run
  if (isLeague(gym) && gym !== rosterIn(region)[0]) return
  await $.store.set(GYM_OPEN_TOLD_KEY, gym.key)
  if (isLeague(gym) && region === 'johto') {
    toast($, '🏆 ' + t(bySurface("Johto's Elite Four await you at the Indigo Plateau! The Gyms tab says what they ask of your team.", "Johto's Elite Four await you at the Indigo Plateau! /pokemon gyms says what they ask of your team, and /pokemon gym faces them.")))
    note($, 'gym', t('The Johto League opened'))
    return
  }
  if (isLeague(gym)) {
    toast($, '🏆 ' + t(bySurface('The Elite Four await you at the Indigo Plateau! The Gyms tab says what they ask of your team.', 'The Elite Four await you at the Indigo Plateau! /pokemon gyms says what they ask of your team, and /pokemon gym faces them.')))
    note($, 'gym', t('The Indigo Plateau opened'))
    return
  }
  const where = bySurface("Leader {leader}'s gym is open! The Gyms tab has your best picks for it, and the Challenge button.", "Leader {leader}'s gym is open! /pokemon gyms tells your best picks for it, and /pokemon gym challenges the leader.")
  toast($, '🏟 ' + t(where, { leader: gym.leader }))
  note($, 'gym', t("Leader {leader}'s gym opened", { leader: gym.leader }))
}

// The mons of your box best for a gym, as many as PICKS: the ones whose work wears its team
// out in the fewest hits, the higher level first among equals, any that can't touch a
// leader's mon last; each with how it would fare in a word
const PICKS = 3
export function bestPicks(gym) {
  return Object.keys(S.stats)
    .filter(switchable)
    .map((name) => ({ name, level: levelOf(name), ...gymMatch(gym, name, levelOf(name)) }))
    .sort((a, b) => a.hits - b.hits || b.level - a.level)
    .slice(0, PICKS)
}

// What a gym asks of your mons, in words: the types strong and weak against its team
export function adviceLine(gym) {
  const { strong, weak } = typeAdvice(gym)
  return [t('Strong here: {types}', { types: strong.map((type) => typeName(type)).join(', ') || t('none in particular') }), t('weak here: {types}', { types: weak.map((type) => typeName(type)).join(', ') || t('none in particular') })].join(' · ')
}

// The mon on show, as it would fare in a gym
export const onShowLine = (gym) => t('On show: {name} Lv. {level}, {word}.', { name: nameOf(S.mon), level: levelOf(S.mon), word: gymMatch(gym, S.mon, levelOf(S.mon)).word })

// The trainer to take on next, their type, when they can be challenged or that they can, and
// a gym's prize or the Plateau's run
// what else its leader waits for, said too while the level is still to come
export const gymWhen = (gym) => {
  const gate = gateOpen(gym) ? null : '🔒 ' + t(gateOf(gym).riddle)
  if (topLevel() < gym.opensAt) return t('Opens once one of your mons reaches Lv. {level}.', { level: gym.opensAt }) + (gate ? ' ' + gate : '')
  if (gate) return gate
  return runWaits(gym) ? t('Open once your team is ready.') : t('Open now: /pokemon gym, or Challenge.')
}
export const nextGymLine = (gym) =>
  t('Next: {trainer}, {type}.', { trainer: titled(gym), type: typeWords(gym) }) + ' ' + gymWhen(gym) + ' ' + (isLeague(gym) ? runLine(regionOf(gym)) : t('Their prize: the {badge} Badge and {tm}.', { badge: gym.badge, tm: tmItem(gym) }))

// /pokemon gyms: a region's badges won, the gym to take on next and when it opens, and the rest
// a secret; with Johto set off for, the other region named, and Red once Johto's Champion
export function gymsText(challenges = null, region = gymRegion()) {
  const won = wonIn(region)
  const gyms = gymsIn(region)
  const next = nextFoe(region)
  // An island's trial today, taken on before the Plateau, as its own lines tell
  const trial = region === 'kanto' && !runRegion() && islandsKnown() ? trialFoe() : null
  const plateau = trial || nextGym(won, region) || !next ? [] : ['🏆 Indigo Plateau. ' + nextGymLine(next)]
  const lines = [...gyms.map((g) => (won[g.key] ? '🏅 ' + t('{badge} Badge, from {leader} ({type})', { badge: g.badge, leader: g.leader, type: g.type }) : g === next ? '🏟 ' + nextGymLine(g) : '❔ ???')), ...plateau]
  const picks = next ? bestPicks(next).map((p) => nameOf(p.name) + ' Lv. ' + p.level + ' (' + p.word + ')') : []
  const advice = next && !trial ? ['', adviceLine(next), onShowLine(next), ...(picks.length > 0 ? [t('Your best picks: {picks}. /pokemon <mon> shows one.', { picks: picks.join(', ') })] : [])] : []
  const johto = canDepart() ? ['', t('⛵ Johto waits! /pokemon johto go sets off on the S.S. Aqua.')] : []
  const red = region === 'johto' && isJohtoChampion() ? ['', redLine()] : []
  const orange = region === 'kanto' && islandsKnown() ? ['', ...orangeLines(topLevel(), runRegion())] : []
  const other = departed() ? ['', t(region === 'johto' ? "/pokemon gyms kanto shows Kanto's." : "/pokemon gyms johto shows Johto's.")] : []
  const title = departed() ? t(region === 'johto' ? "Johto's badges {won} of {all}:" : "Kanto's badges {won} of {all}:", { won: Object.keys(won).length, all: gyms.length }) : t('Badges {won} of {all}:', { won: Object.keys(won).length, all: gyms.length })
  return [title, ...lines, ...advice, ...red, ...orange, ...challengeLines(challenges), ...johto, ...other].join('\n')
}
