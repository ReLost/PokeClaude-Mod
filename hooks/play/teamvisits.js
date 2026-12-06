// A mon of your team that isn't on show nor out as a buddy drops by now and then while Claude
// works: it walks in beside your mon, as a friend's partner does, plays its gag, as
// teamgags.js has them, or hops about, and walks off. Your mon greets it with a heart, then a
// puzzled "?", so it never reads as a wild mon coming. About once in TEAM_VISIT_ODDS beats, with
// nothing else on the scene; Cozy mode has it too.

import { SPRITES } from '../frames.js'
import { displayName } from '../names.js'
import { focusOn } from '../focus.js'
import { partnerCanCome, partnerStop } from '../layout.js'
import { S } from '../state.js'
import { isGone } from '../status.js'
import { crewVariant, partyList } from '../team.js'
import { CUES, gagOf, TEAM_STAY, teamStayed } from '../teamgags.js'
import { YAWN_TICKS } from '../fatigue.js'
import { teleports } from '../teleport.js'
import { DEBUG_KEY } from '../storekeys.js'

const TEAM_VISIT_ODDS = 90

// The team's mons that may drop by: not the one on show, not a buddy out, drawn, in the box,
// and with a gag of its own, as one with nothing to show would only stand there
export const teamVisitors = () => {
  const out = S.buddies.map((b) => b.name)
  return partyList().filter((name) => name !== S.mon && !out.includes(name) && SPRITES[name] && !isGone(name) && gagOf(name))
}

// A team mon over now, picked at random, or the one named; whether it came
export function startTeamVisit(random = Math.random, wanted = null) {
  const team = teamVisitors()
  const mon = wanted ?? team[Math.floor(random() * team.length)]
  if (!mon || !SPRITES[mon]) return false
  const gag = gagOf(mon)
  if (!gag) return false
  // A Psychic one teleports in and out where it stands, rather than walking
  const v = { mon, variant: crewVariant(mon, S.dexShiny), team: true, gag, ...(teleports(mon) ? { teleport: true } : {}) }
  if (!partnerCanCome(v)) return false
  S.visitor = { ...v, start: S.tick, stop: partnerStop(v), stay: TEAM_STAY, cued: false }
  return true
}

export function maybeTeamVisit(random = Math.random) {
  if (S.visitor || S.wild || S.choosing || !S.working || focusOn() || random() >= 1 / TEAM_VISIT_ODDS) return
  startTeamVisit(random)
}

// How long the mon on show stands puzzled by a gag: the "?" of a buddy's hide-and-seek, never
// the "!" it calls you over with
const STARTLED_TICKS = 40

// Each tick: what a gag does to the mon on show, once, at its cue
export function stepTeamVisit() {
  const v = S.visitor
  if (!v?.team || v.cued || !(v.gag in CUES)) return
  const stayed = teamStayed(v)
  if (stayed === null || stayed < CUES[v.gag]) return
  S.visitor = { ...v, cued: true }
  if (v.gag === 'yawn') {
    S.yawnUntil = S.tick + YAWN_TICKS
    return
  }
  S.reaction = 'search'
  S.reactionUntil = S.tick + STARTLED_TICKS
}

// /pokemon teamvisit [mon], debug: a team mon over now, or the one named, if it can come
export async function teamVisitCommand($, typed) {
  if ((await $.store.get(DEBUG_KEY)) !== true) return null
  const wanted = typed.trim().toLowerCase() || null
  if (wanted && !SPRITES[wanted]) return { text: 'No mon named "' + wanted + '".' }
  if (S.visitor && !S.visitor.team) return { text: 'Someone is over with your mon already. Try again once they have gone.' }
  S.visitor = null
  if (!wanted && teamVisitors().length === 0) return { text: 'No team mon with a gag of its own is free to drop by: the Party tab picks your team.' }
  if (wanted && !gagOf(wanted)) return { text: displayName(wanted) + ' has no gag of its own, so it never drops by.' }
  return { text: startTeamVisit(Math.random, wanted) ? 'A team mon drops by.' : 'No room beside your mon for a visitor now.' }
}
