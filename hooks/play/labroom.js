// The Lab's room as it moves, this session's alone: Professor Oak walking from station to station
// and standing a while at each, napping at his desk from midnight till six; and now and then a visitor, Daisy, Mom, or a mon of your team, walking in, saying a word,
// and going. The stations of what the room has: the aquarium, the terrarium, and the telescope as
// the research brings them, the incubator as its level opens it, and the examination table while a
// mon is studied there. It moves a step a frame of the picture; lab-art.js draws it.

import { STATIONS } from '../lab-art.js'
import { S } from '../state.js'
import { displayName } from '../names.js'
import { t } from '../i18n.js'

// The hours he naps at his desk, from midnight till six
const NAP_HOURS = [0, 6]
// He stands a while at a station, between STAY_MIN and STAY_MAX steps, and walks up to WALK_PX
// pixels a step
const STAY_MIN = 10
const STAY_MAX = 25
const WALK_PX = 4
// A visitor comes about once in VISIT_EVERY steps, stays VISIT_STAY steps once in, and walks in
// and out by the room's left edge on the floor's front row
const VISIT_EVERY = 150
const VISIT_STAY = 20
const DOOR = [-24, 94]
const VISIT_SPOT = [12, 94]

// The visitors and their words; a mon's only if your team has one to send, the aquarium's only with it
const VISITORS = [
  { npc: 'daisy', says: ['Grandpa, you forgot your lunch again!', "Have you seen Grandpa's glasses? He's wearing them, isn't he."] },
  { npc: 'mom', says: ['I brought cookies for you both!', "Don't let him keep you up too late, sweetie."] },
]
const MON_SAYS = ['{name} peeks in, curious about everything.', '{name} sniffs at the Poké Balls on the table.']
const AQUARIUM_SAYS = '{name} watches the fish in the aquarium.'

// The room at the start of a session: Oak at his desk, no one else, no step taken
export const freshRoom = () => ({ step: 0, oak: { npc: 'oak', x: STATIONS.desk[0], y: STATIONS.desk[1], target: 'desk', until: 0, walking: false, nap: false }, visitor: null })

const stepTo = (from, to) => from + Math.max(-WALK_PX, Math.min(WALK_PX, to - from))
const toward = (who, [x, y]) => {
  who.x = stepTo(who.x, x)
  who.y = stepTo(who.y, y)
  who.walking = who.x !== x || who.y !== y
}
const at = (who, [x, y]) => who.x === x && who.y === y

// A step of the room, given the stations open now, the mons of your team that can come by (their
// names), whether there's an aquarium, and random(): Oak to his desk and asleep there in his hours
// of sleep, else his while at a station counted from his coming, and on to the next once it's up;
// and the visitor in, staying, and out
export function stepRoom(room, { open, teamMons, aquarium }, random) {
  room.step = (room.step ?? 0) + 1
  const hour = new Date(S.nowMs).getHours()
  const asleep = hour >= NAP_HOURS[0] && hour < NAP_HOURS[1]
  const oak = room.oak
  if (asleep) return napStep(room)
  oak.nap = false
  if (!open.includes(oak.target)) Object.assign(oak, { target: 'desk', until: null })
  const spot = STATIONS[oak.target]
  if (!at(oak, spot)) toward(oak, spot)
  else if (oak.until === null) oak.until = room.step + STAY_MIN + Math.floor(random() * (STAY_MAX - STAY_MIN))
  else if (oak.until <= room.step) {
    const others = open.filter((name) => name !== oak.target)
    Object.assign(oak, { target: others[Math.floor(random() * others.length)] ?? 'desk', until: null })
  }
  stepVisitor(room, { teamMons, aquarium }, random)
}
// Deep in the night: no visitor, and Oak walks to his desk and naps there, his while there counted
// once he wakes
function napStep(room) {
  const oak = room.oak
  room.visitor = null
  Object.assign(oak, { target: 'desk', until: null })
  if (!at(oak, STATIONS.desk)) return toward(oak, STATIONS.desk)
  Object.assign(oak, { nap: true, walking: false })
}
function visitorComes(room, { teamMons, aquarium }, random) {
  if (random() >= 1 / VISIT_EVERY) return
  const kinds = [...VISITORS, ...(teamMons.length > 0 ? [{ team: true }] : [])]
  const picked = kinds[Math.floor(random() * kinds.length)]
  // A mon of the team, any that can come by
  const kind = picked.team ? { mon: teamMons[Math.floor(random() * teamMons.length)] } : picked
  const line = kind.mon ? t(aquarium && random() < 0.5 ? AQUARIUM_SAYS : MON_SAYS[Math.floor(random() * MON_SAYS.length)], { name: displayName(kind.mon) }) : t(kind.says[Math.floor(random() * kind.says.length)])
  room.visitor = { ...(kind.mon ? { mon: kind.mon } : { npc: kind.npc }), x: DOOR[0], y: DOOR[1], until: null, leaving: false, walking: true, line }
}
// The visitor walking in, staying VISIT_STAY steps from its arrival, and walking out; a mon of your
// team put on show, picked as a buddy, or away meanwhile is there instead, so gone from here
function stepVisitor(room, { teamMons, aquarium }, random) {
  const visitor = room.visitor
  if (!visitor) return visitorComes(room, { teamMons, aquarium }, random)
  if (visitor.mon && !teamMons.includes(visitor.mon)) {
    room.visitor = null
    return
  }
  const to = visitor.leaving ? DOOR : VISIT_SPOT
  if (!at(visitor, to)) return toward(visitor, to)
  if (visitor.leaving) room.visitor = null
  else if (visitor.until === null) visitor.until = room.step + VISIT_STAY
  else if (visitor.until <= room.step) visitor.leaving = true
}
// Who's speaking, once in and till leaving: the visitor's name, or a mon's own words
export const visitorLine = (visitor) => (!visitor || visitor.walking || visitor.leaving ? null : visitor.mon ? '💬 ' + visitor.line : '💬 ' + t(visitor.npc === 'mom' ? 'Mom' : 'Daisy') + ': ' + visitor.line)
