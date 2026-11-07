// The gyms in play: a challenge you start, the leader's mons coming one after another as foes
// the mon on show fights with your work, a badge, an item, and Trainer XP for the win, and for
// a loss the mon left on 1 HP to try again. The battle runs on S.wild, marked gym. Once all
// eight badges are won, the Indigo Plateau's trainers are battled the same way, their run
// kept by play/league.js.

import { callBuddy } from '../buddy.js'
import { displayName } from '../names.js'
import { TICK_MS } from '../constants.js'
import { BADGE_SIZE, badgeSvg, bigLeaderSvg, LEADER_SIZE, leaderSvg } from '../gym-art.js'
import { edgeOf, foeHits, GYMS, gymFoe, gymMatch, gymsOf, matchupWords, nextGym, titled, tmItem, typeAdvice, typeWords } from '../gyms.js'
import { withHp } from '../hp.js'
import { dropFor } from '../items.js'
import { battleFits, wildAt } from '../layout.js'
import { knowsMove, levelOf, nameOf } from '../records.js'
import { S } from '../state.js'
import { MONS } from '../sprites.js'
import { isDown, isFainted, isGone, isHealing, isTuckedIn } from '../status.js'
import { andList } from '../texts.js'
import { isOpen } from '../trainerlevel.js'
import { fleeingWild, newWild } from '../wild.js'
import { giveItem } from './bag.js'
import { logOnce } from './errors.js'
import { badgeNews, oakTells } from './guide.js'
import { learnMove } from './growth.js'
import { note, tally } from './journaling.js'
import { endRun, loadLeague, loadRoster, nextMember, runLine, teamShortfall, winMember } from './league.js'
import { panesChanged } from './panes.js'
import { markDex, saveRecords } from './saving.js'
import { speechBubble } from '../band.js'
import { trainerByKey } from '../story.js'
import { backTomorrow, loseStory, winStory } from './story.js'
import { smallToast, toast } from './toasts.js'
import { rowsOf } from '../sprites.js'
import { FRAME_ROWS } from './buttons.js'
import { callTrainerScene } from './trainerwalking.js'

export const gymOf = (wild) => trainerByKey(wild?.gym?.key)

// Whether a trainer is one of the Indigo Plateau's rather than a gym's leader
const isLeague = (gym) => S.leagueRoster.includes(gym)
// One of the story's, your rival or Team Rocket
const isStory = (gym) => Boolean(gym.beat)

// The trainer to take on next: the next gym's leader, or with all eight badges the Plateau's
export const nextFoe = () => nextGym(S.gyms) ?? nextMember()

// The level of your best mon, which opens the gyms
export const topLevel = () => Math.max(0, ...Object.keys(S.stats).filter((name) => !isGone(name)).map(levelOf))

// The mon on show as a leader's mons face it, they coming up to its level in Indigo League
export const fighter = () => ({ name: S.mon, level: levelOf(S.mon), scaled: S.difficulty === 'indigo' })

// The badges won, as last saved by any session
export async function loadGyms($) {
  S.gyms = gymsOf(await $.store.get('gyms'))
  return S.gyms
}

// The gym you can take on now, or null: the next one, once your best mon reaches its level,
// with no foe here and your mon free to fight
export function challengeReady() {
  const gym = nextFoe()
  if (S.cozy || !isOpen('gyms') || !gym || S.wild || S.evolving || S.choosing || isDown() || topLevel() < gym.opensAt || runWaits(gym)) return null
  return gym
}

// Whether the Plateau's run can't start yet, your team not ready for it
const runWaits = (gym) => isLeague(gym) && S.league.next === 0 && teamShortfall() !== null

// /pokemon gym and the Challenge button: the next gym's leader, or the Plateau's next trainer,
// sends out the first mon
export async function startGym($) {
  await loadGyms($)
  await loadLeague($)
  await loadRoster($)
  const gym = nextFoe()
  const league = isLeague(gym)
  if (topLevel() < gym.opensAt) return { text: league ? 'The Elite Four wait at the Indigo Plateau until one of your mons reaches Lv. ' + gym.opensAt + '.' : 'Leader ' + gym.leader + "'s gym opens once one of your mons reaches Lv. " + gym.opensAt + '.' }
  if (runWaits(gym)) return { text: 'The Elite Four face only a ready team. ' + teamShortfall() + ' /pokemon party add or remove <mon> changes the party.' }
  if (S.wild) return { text: 'Finish the battle here first.' }
  if (isTuckedIn()) return { text: nameOf(S.mon) + ' is asleep.' }
  if (isDown() || S.evolving) return { text: nameOf(S.mon) + " can't battle right now." }
  if (!gym.team.every(([mon]) => battleFits(mon, 'default'))) return { text: 'The band is too narrow for a gym battle. Widen it and try again.' }
  sendOut($, gym)
  if (league) return { text: 'You face ' + titled(gym) + ' at the Indigo Plateau! ' + nameOf(S.mon) + ' steps up.' }
  return { text: 'You challenge Leader ' + gym.leader + ' of the ' + gym.type + '-type gym! ' + nameOf(S.mon) + ' steps up.' }
}

// A trainer, a gym's, the Plateau's, or the story's, sends out their first mon, and the battle
// is on
export function sendOut($, trainer) {
  S.wild = { ...newWild(gymFoe(trainer, 0, fighter()), Math.floor(Math.random() * 0x7fffffff)), to: 'lead' }
  S.wanderTarget = null
  panesChanged()
  $.ui.invalidate('ui.render')
}

// The leader's mon walks in: it stays until the battle ends, and is marked seen
export function gymArrived($) {
  const gym = gymOf(S.wild)
  S.wild = { ...S.wild, leaveAt: Infinity }
  const { times, words } = edgeOf(S.mon, S.wild.mon)
  const edge = words ? ' ' + nameOf(S.mon) + ' ' + words + (times === 0 ? '! Switch to another mon.' : times >= 2 ? '!' : '.') : ''
  toast($, titled(gym) + ' sent out ' + displayName(S.wild.mon) + ' (Lv. ' + S.wild.level + ')!' + edge)
  markDex($, S.wild.key, { seen: S.nowMs }).catch((err) => logOnce($, err))
}

// A hit lands on the leader's mon, hp left after it; one no type of your mon's can touch says
// so once
export function gymHit($, hp) {
  if (S.wild.hits === Infinity && !S.wild.toldImmune) smallToast($, matchupWords(0) + ' ' + displayName(S.wild.mon) + '...')
  S.wild = { ...S.wild, hp, hitAt: S.tick, toldImmune: true }
  if (hp === 0) gymFoeDown($)
}

// The leader's mon is down: the next comes out, or the leader is beaten
function gymFoeDown($) {
  const gym = gymOf(S.wild)
  const next = S.wild.gym.index + 1
  smallToast($, titled(gym) + "'s " + displayName(S.wild.mon) + ' fainted!')
  if (next < gym.team.length) S.wild = { ...newWild(gymFoe(gym, next, fighter()), Math.floor(Math.random() * 0x7fffffff)), to: 'lead' }
  else (isStory(gym) ? winStory($, gym) : isLeague(gym) ? winMember($, gym) : winGym($, gym)).catch((err) => logOnce($, err))
}

// A battle won or lost stays a moment over the scene: the leader saying their piece, and a
// badge won shining beside them
const MOMENT_TICKS = 8000 / TICK_MS
export const showMoment = (gym, won, ticks = MOMENT_TICKS) => (S.gymMoment = { key: gym.key, won, until: S.tick + ticks })

async function winGym($, gym) {
  S.wild = null
  showMoment(gym, true)
  const now = await $.clock.now()
  const before = await loadGyms($)
  if (before[gym.key]) {
    toast($, 'You beat Leader ' + gym.leader + ' again, but the ' + gym.badge + ' Badge was won already, in another session.')
    panesChanged()
    $.ui.invalidate('ui.render')
    return
  }
  const tm = canGiveTm(gym, S.mon)
  const won = { ...before, [gym.key]: { at: now, mon: S.mon, tm } }
  S.gyms = won
  await $.store.set('gyms', won)
  await oakTells($, badgeNews(gym))
  callTrainerScene('highfive')
  const learned = tm ? await giveTm($, gym, S.mon) : null
  const tmWords = learned ? ' With their TM, ' + learned + '. 💿' : tm ? '' : ' Their TM waits for you until your Bag opens.'
  toast($, 'You beat Leader ' + gym.leader + ' and earned the ' + gym.badge + ' Badge! 🏅' + tmWords)
  callBuddy('cheer')
  note($, 'gym', 'Beat Leader ' + gym.leader + ' with ' + nameOf(S.mon) + ': the ' + gym.badge + ' Badge', S.mon)
  tally($, 'badges')
  await giveItem($, dropFor('gym', 'common', Math.random), 'from Leader ' + gym.leader)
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
  if (canLearnTm(gym, name) && (await learnMove($, name, move, 'from Leader ' + gym.leader + "'s TM"))) return nameOf(name) + ' learned ' + move
  if (!(await giveItem($, tmItem(gym), 'from Leader ' + gym.leader, true))) await oweTm($, gym)
  return null
}

// A TM that went nowhere, its mon gone meanwhile and the Bag not open, owed again
async function oweTm($, gym) {
  const won = await loadGyms($)
  if (!won[gym.key]) return
  S.gyms = { ...won, [gym.key]: { ...won[gym.key], tm: false } }
  await $.store.set('gyms', S.gyms)
}

// Badges won before the gyms gave TMs bring theirs once, each to the mon that won it, told
// in one toast
export async function grantGymTms($) {
  if (S.cozy || !GYMS.some((g) => S.gyms[g.key] && !S.gyms[g.key].tm && canGiveTm(g, S.gyms[g.key].mon))) return
  const won = await loadGyms($)
  const owed = GYMS.filter((g) => won[g.key] && !won[g.key].tm && canGiveTm(g, won[g.key].mon))
  if (owed.length === 0) return
  S.gyms = { ...won, ...Object.fromEntries(owed.map((g) => [g.key, { ...won[g.key], tm: true }])) }
  await $.store.set('gyms', S.gyms)
  const learned = []
  for (const gym of owed) {
    const what = await giveTm($, gym, won[gym.key].mon)
    if (what) learned.push(what)
  }
  if (learned.length > 0) smallToast($, '💿 Your badges brought their TMs: ' + andList(learned) + '.')
  panesChanged()
}

// The mon fighting the leader is out of HP: it stays on 1, and the leader wins this time. At
// the Plateau the run starts again.
const AGAIN = ', and the run starts again from Elite Four Lorelei.'
export async function loseGym($, name) {
  const gym = gymOf(S.wild)
  S.wild = fleeingWild(S.wild, wildAt())
  showMoment(gym, false)
  panesChanged()
  toast($, nameOf(name) + " can't fight on! " + titled(gym) + ' wins this time' + againWords(gym, '. Rest up, then challenge the gym again.'))
  note($, 'gym', 'Lost to ' + titled(gym) + ' with ' + nameOf(name), name)
  S.stats[name] = withHp(name, 1)
  await saveRecords($, [name])
  await closeLost($, gym, true)
}

// What follows a battle lost, given up, or ended: the Plateau's run starts over, and one of
// the story's comes back, Team Rocket stealing on a loss beaten
async function closeLost($, gym, beaten) {
  if (isLeague(gym)) await endRun($)
  if (isStory(gym)) await loseStory($, gym, beaten)
}
// The words after a battle lost, given up, or ended, a gym's own given
const againWords = (gym, gymWords) => (isStory(gym) ? '.' + backTomorrow(gym) : isLeague(gym) ? AGAIN : gymWords)

// A mon of your box that would wear the leader's mon standing out in clearly fewer hits than
// the one on show, by SWITCH_GAIN or more, the best such one, or null. The band and the pane
// ask each frame, so the pick is kept for a second while the foe and your mon stay the same.
const SWITCH_GAIN = 0.75
const SWITCH_KEPT_TICKS = 1000 / TICK_MS
let switchKept = { key: null, pick: null }
export function switchPick() {
  if (!S.wild?.gym || S.wild.phase === 'fleeing') return null
  const key = [S.wild.mon, S.wild.level, S.mon, Math.floor(S.tick / SWITCH_KEPT_TICKS)].join(' ')
  if (switchKept.key !== key) switchKept = { key, pick: bestSwitch() }
  return switchKept.pick
}
function bestSwitch() {
  const able = (name) => name !== S.mon && MONS.includes(name) && !isGone(name) && !isFainted(name) && !isHealing(name)
  const ranked = Object.keys(S.stats)
    .filter(able)
    .map((name) => ({ name, level: levelOf(name), hits: foeHits(S.wild.mon, S.wild.level, name, levelOf(name)) }))
    .sort((a, b) => a.hits - b.hits || b.level - a.level)
  const best = ranked[0]
  return best && best.hits < foeHits(S.wild.mon, S.wild.level, S.mon, levelOf(S.mon)) * SWITCH_GAIN ? best.name : null
}

// The mon on show changed mid-battle: the leader's mon standing takes hits as the new one
// deals them, its level as it came out
export function gymSwitched() {
  if (S.wild?.gym) S.wild = { ...S.wild, hits: foeHits(S.wild.mon, S.wild.level, S.mon, levelOf(S.mon)), toldImmune: false }
}

// /pokemon run in a trainer's battle gives it up, at the Plateau the run with it
export async function forfeitGym($) {
  const gym = gymOf(S.wild)
  S.wild = fleeingWild(S.wild, wildAt())
  panesChanged()
  await closeLost($, gym, false)
  return { text: 'You forfeit the battle with ' + titled(gym) + againWords(gym, '. Challenge the gym again any time.') }
}

// The mon on show can't fight on, fainted or gone to the Pokémon Center, so the battle ends,
// as a forfeit does
export function endGym($) {
  const gym = gymOf(S.wild)
  S.wild = fleeingWild(S.wild, wildAt())
  panesChanged()
  smallToast($, 'The battle with ' + titled(gym) + ' ends: ' + nameOf(S.mon) + " can't fight on" + againWords(gym, '. Challenge the gym again any time.'))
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
// The leader to show now, as { gym, fighting, moment, balls }, or null: the one you battle, or
// for a moment after it the one you beat or lost to
function shownLeader() {
  const fighting = S.wild?.gym && S.wild.phase !== 'fleeing'
  const moment = !fighting && S.gymMoment && S.tick < S.gymMoment.until ? S.gymMoment : null
  const gym = fighting ? gymOf(S.wild) : moment ? trainerByKey(moment.key) : null
  if (!gym) return null
  const balls = fighting ? gym.team.map((_, i) => (i < S.wild.gym.index ? '○' : '●')).join(' ') : ''
  // At the Plateau, which of the run's trainers this is, like 2/5
  const step = fighting && isLeague(gym) ? S.leagueRoster.indexOf(gym) + 1 + '/' + S.leagueRoster.length : fighting && isStory(gym) ? storyStep(gym) : null
  return { gym, fighting, moment, balls, step }
}

// The leader's type in words beside their balls, none for one of the story's
const kindWords = (gym) => (isStory(gym) ? '' : '  ' + typeWords(gym))
// Which of a story beat's trainers this is, like 2/3, for a beat of more than one
function storyStep(gym) {
  const trainers = S.storyBeats.find((beat) => beat.key === gym.beat)?.trainers ?? []
  return trainers.length > 1 ? trainers.findIndex((t) => t.key === gym.key) + 1 + '/' + trainers.length : null
}

export function gymLeaderRow({ Box, Svg, Text }, compact = false) {
  const shown = shownLeader()
  if (!shown) return []
  const { gym, fighting, moment, balls, step } = shown
  const [width, height] = LEADER_SIZE
  const words = compact
    ? fighting ? balls : moment.won ? (gym.badge ? gym.badge + ' Badge!' : 'beaten!') : 'wins this time'
    : fighting ? balls + kindWords(gym) + (step ? '  · ' + step : '') : moment.won ? gym.beaten : gym.wins
  // Once the battle is over, what the leader says in a speech bubble
  const said = [fighting || compact ? Text({ dimColor: Boolean(fighting), children: [words] }) : speechBubble({ Box, Text }, words)]
  const badge = moment?.won && gym.badge ? [Svg({ source: badgeSvg(gym.key), alt: gym.badge + ' Badge', width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX }), Text({ children: ['✨'] })] : []
  return [
    Box({
      flexDirection: 'row',
      gap: 1,
      alignItems: 'center',
      paddingLeft: compact ? 1 : 2,
      flexShrink: 0,
      children: [
        ...(gym.portraits ?? [gym.key]).map((key) => Svg({ source: leaderSvg(key), alt: titled(gym), width: width * LEADER_PX, height: height * LEADER_PX })),
        Box({ flexDirection: 'column', ...(compact ? { flexShrink: 0 } : { flexShrink: 1, minWidth: 0 }), children: [Text({ bold: true, children: [compact ? gym.leader + (step ? ' ' + step : '') : titled(gym)] }), ...said] }),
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

// What the trainer says: their opening words through the battle, their last after it
const trainerWords = ({ gym, fighting, moment }) => (fighting ? gym.says : moment.won ? gym.beaten : gym.wins)

// The trainer shown, by key, fighting or just done, or null with none
export const shownTrainerKey = () => shownLeader()?.gym.key ?? null

// The rows the shown trainer's big row takes, columns wide: the bubble's words wrap in what the
// pictures leave
export function trainerRowRows(columns) {
  const shown = shownLeader()
  const portraits = (shown.gym.portraits ?? [shown.gym.key]).length
  const room = Math.max(10, columns - 8 - Math.ceil((portraits * PORTRAIT_COLUMNS * trainerPx()) / TRAINER_PX))
  const longest = Math.max(...[shown.gym.says, shown.gym.beaten, shown.gym.wins].map((words) => words?.length ?? 0))
  return TRAINER_ROW_FIXED + Math.ceil(longest / room) + (isLeague(shown.gym) ? FRAME_ROWS + 1 : 0)
}

// The scene's rows with the shown trainer's tallest mon out, as the battle goes on
export function trainerTeamRows() {
  const shown = shownLeader()
  return shown ? Math.max(...shown.gym.team.map(([mon]) => rowsOf(mon))) : 0
}

// The trainer in a row of their own under the scene, when the pane has room for it, as an
// errand's person is: their bigger picture, their name and which of a run they are, what they
// say in a speech bubble, their opening words through the battle and their last after it, the
// balls of their team left under it, and the buttons given
export function gymTrainerRow({ Box, Svg, Text }, buttons) {
  // The battle may have ended while the pane read the bag
  const shown = shownLeader()
  if (!shown) return []
  const { gym, fighting, moment, balls, step } = shown
  const [width, height] = LEADER_SIZE
  const words = trainerWords(shown)
  const badge = moment?.won && gym.badge ? [Svg({ source: badgeSvg(gym.key), alt: gym.badge + ' Badge', width: BADGE_SIZE * BADGE_PX, height: BADGE_SIZE * BADGE_PX })] : []
  const lines = [
    Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [Text({ bold: true, children: [titled(gym) + (step ? '  · ' + step : '')] }), ...badge] }),
    ...(words ? [speechBubble({ Box, Text }, words)] : []),
    ...(fighting ? [Text({ dimColor: true, children: [balls + kindWords(gym)] })] : []),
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
        ...(gym.portraits ?? [gym.key]).map((key) => Svg({ source: bigLeaderSvg(key), alt: titled(gym), width: width * trainerPx(), height: height * trainerPx() })),
        Box({ flexDirection: 'column', paddingLeft: 1, flexShrink: 1, minWidth: 0, children: lines }),
      ],
    }),
  ]
}

// The terminal, with no pictures beside the scene, has the leader in a line of words over it
export function gymLeaderLine({ Box, Text }) {
  const shown = shownLeader()
  if (!shown) return []
  const { gym, fighting, moment, balls, step } = shown
  const words = fighting ? balls + kindWords(gym) + (step ? '  · ' + step : '') : !moment.won ? 'wins this time' : gym.badge ? 'the ' + gym.badge + ' Badge is yours! 🏅' : 'beaten! 🏆'
  return [Box({ paddingLeft: 2, children: [Text({ children: [Text({ bold: true, children: ['🏟 ' + titled(gym)] }), '  ' + words] })] })]
}

// Once a gym opens, as one of your mons reaches its level, it's told once, saved so no
// session tells it again, as the Challenge button waits in the Gyms tab
export async function tellGymOpen($) {
  const gym = nextFoe()
  if (S.cozy || !isOpen('gyms') || !gym || topLevel() < gym.opensAt || (await $.store.get('gymOpenTold')) === gym.key) return
  // The Plateau is told once as it opens, not for each trainer of a run
  if (isLeague(gym) && gym !== S.leagueRoster[0]) return
  await $.store.set('gymOpenTold', gym.key)
  if (isLeague(gym)) {
    toast($, '🏆 The Elite Four await you at the Indigo Plateau! The Gyms tab says what they ask of your team.')
    note($, 'gym', 'The Indigo Plateau opened')
    return
  }
  toast($, '🏟 Leader ' + gym.leader + "'s gym is open! The Gyms tab has your best picks for it, and the Challenge button.")
  note($, 'gym', 'Leader ' + gym.leader + "'s gym opened")
}

// The mons of your box best for a gym, as many as PICKS: the ones whose work wears its team
// out in the fewest hits, the higher level first among equals, any that can't touch a
// leader's mon last; each with how it would fare in a word
const PICKS = 3
export function bestPicks(gym) {
  return Object.keys(S.stats)
    .filter((name) => MONS.includes(name) && !isGone(name) && !isFainted(name))
    .map((name) => ({ name, level: levelOf(name), ...gymMatch(gym, name, levelOf(name)) }))
    .sort((a, b) => a.hits - b.hits || b.level - a.level)
    .slice(0, PICKS)
}

// What a gym asks of your mons, in words: the types strong and weak against its team
export function adviceLine(gym) {
  const { strong, weak } = typeAdvice(gym)
  return ['Strong here: ' + (strong.join(', ') || 'none in particular'), 'weak here: ' + (weak.join(', ') || 'none in particular')].join(' · ')
}

// The mon on show, as it would fare in a gym
export const onShowLine = (gym) => 'On show: ' + nameOf(S.mon) + ' Lv. ' + levelOf(S.mon) + ', ' + gymMatch(gym, S.mon, levelOf(S.mon)).word + '.'

// The trainer to take on next, their type, when they can be challenged or that they can, and
// a gym's prize or the Plateau's run
export const gymWhen = (gym) =>
  topLevel() < gym.opensAt ? 'Opens once one of your mons reaches Lv. ' + gym.opensAt + '.' : runWaits(gym) ? 'Open once your team is ready.' : 'Open now: /pokemon gym, or Challenge.'
export const nextGymLine = (gym) =>
  'Next: ' + titled(gym) + ', ' + typeWords(gym) + '. ' + gymWhen(gym) + ' ' + (isLeague(gym) ? runLine() : 'Their prize: the ' + gym.badge + ' Badge and ' + tmItem(gym) + '.')

// /pokemon gyms: each badge won, the gym to take on next and when it opens, and the rest a secret
export function gymsText(won) {
  const next = nextGym(won) ?? nextMember()
  const plateau = nextGym(won) || !next ? [] : ['🏆 Indigo Plateau. ' + nextGymLine(next)]
  const lines = [...GYMS.map((g) => (won[g.key] ? '🏅 ' + g.badge + ' Badge, from ' + g.leader + ' (' + g.type + ')' : g === next ? '🏟 ' + nextGymLine(g) : '❔ ???')), ...plateau]
  const picks = next ? bestPicks(next).map((p) => nameOf(p.name) + ' Lv. ' + p.level + ' (' + p.word + ')') : []
  const advice = next ? ['', adviceLine(next), onShowLine(next), ...(picks.length > 0 ? ['Your best picks: ' + picks.join(', ') + '. /pokemon <mon> shows one.'] : [])] : []
  return ['Badges ' + Object.keys(won).length + ' of ' + GYMS.length + ':', ...lines, ...advice].join('\n')
}
