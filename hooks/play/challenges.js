// The challenges of Trainer Lv. 10, as challenges.js lays them out: /pokemon rematch with a gym's
// leader or one of the Plateau's, once a day each, its win bringing an item; and /pokemon tower,
// the Battle Tower's battles one after another till one is lost, an item every TOWER_PRIZE_EVERY
// wins and the best streak kept. Both fight with the mon on show, its HP going on from battle to
// battle as at the Plateau, and Cozy mode sets them aside with the gyms. The trainer battled is
// kept as S.challenger, so the battle finds it by its key as it does any trainer's.

import { callBuddy } from '../buddy.js'
import { faceKeyAt, faceOf, rematchable, rematchesOf, rematchLevel, rematchOf, towerOf, towerStart, towerTrainer } from '../challenges.js'
import { titled } from '../gyms.js'
import { dropFor } from '../items.js'
import { cozyAside } from '../modes.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen, shutReply } from '../trainerlevel.js'
import { bySurface } from '../surface.js'
import { orangeBest, orangeChampion } from '../orange.js'
import { ORANGE_CREW } from '../gyms-orange.js'
import { giveItem } from './bag.js'
import { cantBattle, loadGyms, sendOut, showMoment, topLevel } from './gyms.js'
import { changeOrange, firstPartWords, loadOrange, startWords } from './islands.js'
import { note } from './journaling.js'
import { isJohtoChampion, loadLeague, loadRoster } from './league.js'
import { JOHTO_LEAGUE } from '../gyms-johto.js'
import { panesChanged } from './panes.js'
import { toast } from './toasts.js'
import { practiceNow } from './trialpractice.js'
import { callTrainerScene } from './trainerwalking.js'
import { t } from '../i18n.js'
import { dayKey } from '../dates.js'
import { andList } from '../names.js'
import { REMATCHES_KEY, TOWER_KEY } from '../storekeys.js'

export const TOWER_PRIZE_EVERY = 7

// The challenges as the Gyms tab and /pokemon gyms tell them, once Trainer Lv. 10 opens them, or
// null: the rematches open today and those won today, at the level they'd be, and the Tower's
// best, its runs, and the run on with the trainer it brings next
export async function challengeView($) {
  if (S.cozy || !isOpen('rematch')) return null
  S.nowMs = await $.clock.now()
  await loadRematches($)
  await loadOrange($)
  const tower = await loadTower($)
  const all = rematchesAll()
  const open = rematchesToday()
  const next = tower.run ? towerAt(tower.run, tower.run.streak) : null
  return { level: rematchLevel(topLevel()), all, open, done: all.filter((g) => !open.includes(g)), tower, next }
}

// The challenges in lines, for a terminal
export function challengeLines(view) {
  if (!view) return []
  const rematches = view.all.length === 0
    ? t("Rematches: a leader you beat takes one, once a day; the Plateau's once you are Champion.")
    : view.open.length === 0
      ? t('Rematches: every one won today. Back tomorrow.')
      : t('Rematches today, at Lv. {level}: {trainers}. /pokemon rematch <name>.', { level: view.level, trainers: andList(view.open.map(titled)) })
  const tower = view.next
    ? t('Battle Tower: a streak of {n} on, {trainer} next at Lv. {level}. /pokemon tower, or tower leave. Best {best}.', { n: view.tower.run.streak, trainer: titled(view.next), level: view.next.team[0][1], best: view.tower.best })
    : t('Battle Tower: best streak {best} in {runs} runs. /pokemon tower starts a run.', { best: view.tower.best, runs: view.tower.runs })
  return ['', '⚔️ ' + rematches, '🗼 ' + tower]
}

// The rematches and the Tower as last saved by any session
export async function loadRematches($) {
  S.rematches = rematchesOf(await $.store.get(REMATCHES_KEY))
  return S.rematches
}
export async function loadTower($) {
  S.tower = towerOf(await $.store.get(TOWER_KEY))
  return S.tower
}

// Why a challenge can't be had: Cozy mode setting it aside with the gyms, or its level not reached
const shutNow = (feature) => (S.cozy ? cozyAside('Gyms') : !isOpen(feature) ? shutReply(feature) : null)

// The leaders and Plateaus' trainers beaten, Kanto's and Johto's, the faces the Battle Tower knows
const leadersBeaten = () => [...rematchable(S.gyms, S.leagueRoster, S.league.fame.length > 0), ...rematchable(S.johtoGyms, JOHTO_LEAGUE, isJohtoChampion(), 'johto')]
// The trainers a rematch is had with, and those of them open today, not won against yet today: the
// beaten, and from 1.6.2 the Orange Crew, once Drake is
export const rematchesAll = () => [...leadersBeaten(), ...(orangeChampion() ? ORANGE_CREW : [])]
const towerAt = (run, n) => towerTrainer(run, n, leadersBeaten())
// The run with the face of its battle at hand written down, so winning a badge while it is on
// cannot reach back and change who it gives, and the panes read the face rather than working
// the whole chain out again on every draw
// A run from before the face was written down keeps the one its chain was already giving, so
// adopting it changes nothing the player was looking at
const withFace = (run) => ({ ...run, face: run.face ?? faceOf(run, run.streak, leadersBeaten()).key })
export const rematchesToday = () => rematchesAll().filter((g) => S.rematches[g.key]?.day !== dayKey(S.nowMs))

// Whether a challenge waits for you: a Battle Tower run on. The rematches open today wait
// unmarked, as they come every day.
export const challengeWaits = () => !S.cozy && isOpen('tower') && Boolean(S.tower.run)

// /pokemon rematch lists the trainers open today, and rematch <name> takes one on
export async function rematchCommand($, wanted) {
  const shut = shutNow('rematch')
  if (shut) return shut
  S.nowMs = await $.clock.now()
  await loadGyms($)
  await loadLeague($)
  await loadRoster($)
  await loadRematches($)
  await loadOrange($)
  const all = rematchesAll()
  if (all.length === 0) return { text: t("No rematch yet: a gym's leader is open to one once you have their badge, and the Plateau's once you are Champion.") }
  const open = rematchesToday()
  const level = rematchLevel(topLevel())
  if (!wanted) {
    if (open.length === 0) return { text: t('You had every rematch today. Come back tomorrow.') }
    return { text: t('Rematches open today, their mons fully evolved at Lv. {level}: {trainers}. /pokemon rematch <name> takes one on.', { level, trainers: andList(open.map(titled)) }) }
  }
  const name = wanted.toLowerCase()
  // Koga, Bruno, and Lance each have two rematches, Kanto's and Johto's: the one still open today first
  const named = all.filter((g) => g.key === name || g.leader.toLowerCase() === name || g.leader.toLowerCase().endsWith(' ' + name))
  const trainer = named.find((g) => open.includes(g)) ?? named[0]
  if (!trainer) return { text: t('No rematch with "{name}". /pokemon rematch lists the ones open today.', { name: wanted }) }
  if (!open.includes(trainer)) return { text: t('You won your rematch with {trainer} today. Come back tomorrow.', { trainer: titled(trainer) }) }
  const challenger = rematchOf(trainer, level)
  // Luana's needs a buddy, as her trial did
  const buddy = trainer.orange ? firstPartWords(challenger) : null
  if (buddy) return { text: buddy }
  const why = cantBattle(challenger.team)
  if (why) return why
  // The day it was taken on, so one won past midnight counts for that day, and an Orange Crew trial's
  // first part, all of it now
  S.challenger = { ...challenger, day: dayKey(S.nowMs), ...(trainer.stage ? { practice: practiceNow(trainer.key) } : {}) }
  sendOut($, S.challenger)
  const brings = startWords(S.challenger)
  const best = trainer.stage ? await keepBest($, trainer.key, S.challenger.practice) : ''
  return { text: t('A rematch! {trainer}: “{words}” Their mons are at Lv. {level}.', { trainer: titled(challenger), words: t(challenger.says), level }) + brings + best }
}
// A rematch's first part kept if it beats the best so far, and said so, after a space
async function keepBest($, key, hits) {
  let beaten = false
  await changeOrange($, (orange) => {
    beaten = hits > orangeBest(key)
    return beaten ? { ...orange, bests: { ...orange.bests, [key]: hits } } : orange
  })
  if (beaten) panesChanged()
  return beaten ? ' ⭐ ' + t('Your best yet!') : ''
}

// A rematch won: the day's kept, so it's open again tomorrow, and an item
export async function winRematch($, gym) {
  S.wild = null
  showMoment(gym, true)
  callTrainerScene('highfive')
  const day = typeof gym.day === 'string' ? gym.day : dayKey(await $.clock.now())
  const saved = await loadRematches($)
  // The day as saved, or a later one another session won it on, is won already, never moved back
  if (typeof saved[gym.rematch]?.day === 'string' && saved[gym.rematch].day >= day) {
    toast($, t('You won the rematch with {trainer} again, but it was won today already, in another session.', { trainer: titled(gym) }))
    panesChanged()
    return
  }
  S.rematches = { ...saved, [gym.rematch]: { day, wins: (saved[gym.rematch]?.wins ?? 0) + 1 } }
  await $.store.set(REMATCHES_KEY, S.rematches)
  toast($, t('You won the rematch with {trainer}!', { trainer: titled(gym) }) + ' 🏆')
  callBuddy('cheer')
  note($, 'gym', t('Won a rematch with {trainer}, with {name}', { trainer: titled(gym), name: nameOf(S.mon) }), S.mon)
  await giveItem($, dropFor('gym', 'common', Math.random), t('from {trainer}', { trainer: titled(gym) }))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// /pokemon tower takes on the Tower's next battle, starting a run where none is on, and tower
// leave ends the run between battles, its streak kept
export async function towerCommand($, words) {
  const shut = shutNow('tower')
  if (shut) return shut
  await loadGyms($)
  await loadLeague($)
  await loadRoster($)
  const tower = await loadTower($)
  if (words === 'leave') return leaveTower($, tower)
  if (words) return { text: t('/pokemon tower takes on the next battle, and /pokemon tower leave ends your run between battles.') }
  const run = withFace(tower.run ?? { seed: Math.floor(Math.random() * 0x7fffffff), start: towerStart(topLevel()), streak: 0 })
  const challenger = towerAt(run, run.streak)
  const why = cantBattle(challenger.team)
  if (why) return why
  // A run from before the face was written down has it written down now, as a run starting does
  if (!tower.run || !tower.run.face) {
    S.tower = { ...tower, run }
    await $.store.set(TOWER_KEY, S.tower)
  }
  S.challenger = challenger
  sendOut($, challenger)
  return { text: t('Battle Tower, battle {n}! {trainer}: “{words}” Their mons are at Lv. {level}.', { n: run.streak + 1, trainer: titled(challenger), words: t(challenger.says), level: challenger.team[0][1] }) }
}

async function leaveTower($, tower) {
  if (S.wild?.trainer && S.challenger?.tower !== undefined) return { text: t('Finish the battle first, or give it up with /pokemon run.') }
  if (!tower.run) return { text: t("You aren't in the Battle Tower. /pokemon tower starts a run.") }
  const streak = tower.run.streak
  await endTowerRun($)
  return { text: t('You leave the Battle Tower with a streak of {n}.', { n: streak }) }
}

// A Tower battle won: the streak goes on, the best kept, and every TOWER_PRIZE_EVERY wins an item
export async function winTower($, gym) {
  S.wild = null
  showMoment(gym, true)
  const tower = await loadTower($)
  if (!foughtNow(tower, gym)) {
    toast($, t('You beat {trainer}, but that Battle Tower run went on in another session.', { trainer: titled(gym) }))
    panesChanged()
    return
  }
  const streak = tower.run.streak + 1
  const best = streak > tower.best
  // The next battle's face settled now, by the chain as it stands, rather than as the badges
  // stand whenever the run is next looked at
  const run = { ...tower.run, streak, face: faceKeyAt(tower.run, streak, leadersBeaten(), tower.run.face ?? null) }
  S.tower = { ...tower, best: Math.max(tower.best, streak), run }
  await $.store.set(TOWER_KEY, S.tower)
  toast($, t('You beat {trainer}! Battle Tower: {n} wins in a row.', { trainer: titled(gym), n: streak }) + (best ? ' ' + t('A new best!') : '') + ' ' + t(bySurface('🗼 Next battle in the Gyms tab brings the next.', '/pokemon tower for the next.')))
  callBuddy('cheer')
  if (streak % TOWER_PRIZE_EVERY === 0) await giveItem($, dropFor('gym', 'common', Math.random), t('for {n} wins in a row in the Battle Tower', { n: streak }))
  panesChanged()
  $.ui.invalidate('ui.render')
}

// Whether the run as saved is the one a battle was fought in, at that battle still, as another
// session may have ended it, started another, or fought the battle meanwhile
const foughtNow = (tower, gym) => tower.run?.seed === gym.seed && tower.run.streak === gym.tower

// The run over, lost, given up, or left: its streak noted, the best kept, a run more counted. A
// battle's end, gym given, ends only the run it was fought in.
export async function endTowerRun($, gym = null) {
  const tower = await loadTower($)
  if (!tower.run || (gym && !foughtNow(tower, gym))) return
  const streak = tower.run.streak
  S.tower = { best: Math.max(tower.best, streak), runs: tower.runs + 1, run: null }
  await $.store.set(TOWER_KEY, S.tower)
  note($, 'gym', t('Battle Tower: a streak of {n}', { n: streak }), S.mon)
  panesChanged()
}
