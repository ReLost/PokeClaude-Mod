// Professor Oak's incubator's helpers as the save keeps them: two roles at once, warming and
// powering, each with its helpers from the Box taking turns, picked by hand, or none, tiring by the
// work they do and resting; a turn's work by them, as play/labwork.js asks for it; and the helpers in
// words, as the Lab tab and /pokemon incubator tell them.
import { INCUBATOR_JOBS, INCUBATOR_ROLES, incubatorWorkOf, typesOf } from '../incubatorwork.js'
import { t, typeName } from '../i18n.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { helpersOf, movedOn, registerJob, rolesStanding } from './jobs.js'
import { changeWork, readWork, withRole } from './jobwork.js'
import { roleView } from './jobroles.js'
import { note } from './journaling.js'
import { tabChanged } from './panes.js'
import { LAB_PANE_ID } from './paneids.js'
import { INCUBATOR_WORK_CLAIM_KEY, INCUBATOR_WORK_KEY } from '../storekeys.js'

const jobName = (role) => 'incubator-' + role
// The mons that may help in a role: of its kinds, in your Box, out of your party, and the rest
// play/jobs.js asks
export const incubatorHelpers = (role) => helpersOf(jobName(role), INCUBATOR_JOBS[role])
for (const role of INCUBATOR_ROLES) registerJob(jobName(role), () => S.incubatorWork?.roles[role])

// Whether the helpers work: once the incubator is open, and not in Cozy mode, which sets it aside
export const incubatorHelpersOn = () => !S.cozy && isOpen('incubator')

// The helpers' work as saved, kept as this session last read it
export async function readIncubatorWork($) {
  return readWork($, INCUBATOR_WORK)
}

// The roles at work as the incubator stands, the Fire helper working given: warming only while an
// Egg in it warms, and powering while it stands empty, or beside a Fire helper warming
const stageNow = () => (S.incubatorWork && incubatorHelpersOn() ? S.incubatorStage : null)
const rolesAtWork = (warming) => [...(stageNow() === 'warming' ? ['fire'] : []), ...(stageNow() === 'empty' || (stageNow() === 'warming' && warming) ? ['electric'] : [])]
// The helper working in each role as what may help changes, each role holding the one working, or
// one picked by hand while it rests too, so no other job takes it meanwhile, and none while it has
// no work or the incubator is shut; the Lab drawn again as a helper changes or rests
const roleOf = (role) => ({ job: jobName(role), core: INCUBATOR_JOBS[role], state: S.incubatorWork?.roles[role] })
export function settleIncubatorHelpers() {
  const fire = rolesStanding(['fire'], rolesAtWork(false), roleOf)
  const electric = rolesStanding(['electric'], rolesAtWork(fire.working.fire), roleOf)
  const working = { ...fire.working, ...electric.working }
  const resting = [fire.resting, electric.resting].filter(Boolean).join()
  if (INCUBATOR_ROLES.every((role) => working[role] === S.incubatorWorking[role]) && resting === S.incubatorResting) return
  S.incubatorWorking = working
  S.incubatorResting = resting
  tabChanged(LAB_PANE_ID)
}
// The incubator as play/labwork.js last read or saved it, its helpers settled by it
export function setIncubatorStage(stage) {
  if (stage === S.incubatorStage) return
  S.incubatorStage = stage
  settleIncubatorHelpers()
}

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const INCUBATOR_WORK = { name: 'incubatorWork', key: INCUBATOR_WORK_KEY, claimKey: INCUBATOR_WORK_CLAIM_KEY, of: incubatorWorkOf, settle: settleIncubatorHelpers }
function changeIncubatorWork($, change) {
  return changeWork($, INCUBATOR_WORK, change)
}

// A turn's work in a role, so much of it: its helper at it tiring by it, the next stepping in as it
// does, and the work saved, a rank it reached told in the Journal; the one that worked as { name,
// state, paced }, its role's state as it stood and how much of the work it did at its pace, or null
// with none at it or the work not saved
export async function incubatorWorked($, role, amount) {
  if (!incubatorHelpersOn()) return null
  const core = INCUBATOR_JOBS[role]
  let worked = null
  const saved = await changeIncubatorWork($, (work) => {
    // Each try anew, as one lost to another session's write saved none of it
    worked = null
    const state = work.roles[role]
    const helping = incubatorHelpers(role)
    const name = core.workerOf(state, helping, S.nowMs)
    if (!name) return null
    const done = core.workOn(state, amount, { helping, now: S.nowMs })
    worked = { name, state, paced: done.paced }
    return withRole(work, role, done.state)
  })
  if (!saved || !worked) return null
  const rank = core.rankOf(saved.roles[role], worked.name)
  if (rank !== core.rankOf(worked.state, worked.name)) note($, 'egg', '🥚 ' + t("{name} rises to {rank} at Professor Oak's incubator!", { name: nameOf(worked.name), rank: t(rank.name) }))
  return worked
}

// A helper evolved helps on as what it became in its role
export async function incubatorMoved($, from, into) {
  if (!isOpen('incubator')) return
  await changeIncubatorWork($, (work) => {
    const roles = Object.fromEntries(INCUBATOR_ROLES.map((role) => [role, movedOn(INCUBATOR_JOBS[role], work.roles[role], from, into) ?? work.roles[role]]))
    return INCUBATOR_ROLES.some((role) => roles[role] !== work.roles[role]) ? { ...work, roles } : null
  })
}

// The roles as the Lab shows them, each as play/jobroles.js has a role's view
export async function incubatorRoles($) {
  await readIncubatorWork($)
  const work = S.incubatorWork
  const atWork = rolesAtWork(S.incubatorWorking.fire)
  return INCUBATOR_ROLES.map((role) => roleView({ job: jobName(role), core: INCUBATOR_JOBS[role], state: work.roles[role], role, helping: incubatorHelpers(role), working: S.incubatorWorking[role] ?? null, waiting: stageNow() !== null && !atWork.includes(role) }))
}

// The incubator's roles as play/jobroles.js shows them: its presses, each role's core and words,
// the incubator's own words, and its register's sorts, a helper's favorite Eggs those of its types
export const INCUBATOR_BOARD = {
  prefix: 'incubator',
  cores: INCUBATOR_JOBS,
  roles: {
    fire: {
      icon: '🔥',
      name: 'Warming',
      does: 'The Egg in the incubator warms faster, an Egg of a mon sharing a type with the helper faster still.',
      acts: 'Warming the Egg now: {name} {bar}',
      could: "A Fire mon in your Box, out of your party, could warm the incubator's Egg.",
      waiting: 'Nothing to warm now: the helpers wait for an Egg in the incubator.',
      register: "📒 Warmers' register {n}/{all}",
      missing: '{n} more Fire kinds still to find for the register.',
      missingOne: 'One more Fire kind still to find for the register.',
      powerMark: '🔥',
      staminaMark: '🪵',
      marks: '🔥 warmth · 🪵 embers · 😴 rest · 🎯 favorite Eggs',
      sorts: { power: '🔥 Warmth', stamina: '🪵 Embers' },
    },
    electric: {
      icon: '⚡',
      name: 'Powering',
      does: "While the incubator stands empty, Oak's own Egg comes sooner and is rarer more often, now and then of a mon sharing a type with the helper; beside a warmer, the Egg warms a little faster.",
      acts: 'Powering the incubator now: {name} {bar}',
      could: 'An Electric mon in your Box, out of your party, could power the incubator.',
      waiting: 'Nothing to power now: the helpers wait for the incubator to stand empty, or for a warmer beside them.',
      register: "📒 Powerers' register {n}/{all}",
      missing: '{n} more Electric kinds still to find for the register.',
      missingOne: 'One more Electric kind still to find for the register.',
      powerMark: '⚡',
      staminaMark: '🔋',
      marks: '⚡ power · 🔋 charge · 😴 rest · 🎯 favorite Eggs',
      sorts: { power: '⚡ Power', stamina: '🔋 Charge' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'rank'],
  knackOrder: [],
  knackOf: (entry) => typesOf(entry.name).map((type) => typeName(type)).join('/'),
  words: {
    away: '{name} is away from the incubator; it helps again once it can.',
    stepsIn: 'A helper steps in with the next turn.',
    resting: '{name} is resting; the incubator does without meanwhile.',
    awayShort: 'away from the incubator',
    keeps: '{name} keeps to the incubator now, resting as it tires.',
    helps: '{name} helps at the incubator now.',
    cannot: "{mon} can't help in that role now: a mon of the role's type in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon incubator {role} <mon> picks one by hand, /pokemon incubator {role} none does without.',
      manual: '✋ Picked by hand; /pokemon incubator {role} auto has them take turns, /pokemon incubator {role} none does without.',
      none: '🚫 No helper: /pokemon incubator {role} auto has them take turns, or /pokemon incubator {role} <mon> picks one.',
    },
  },
}

// The incubator's helpers' job as play/jobwork.js picks them and presses for them
export const INCUBATOR_JOB = { board: INCUBATOR_BOARD, roles: INCUBATOR_ROLES, cores: INCUBATOR_JOBS, jobName, helping: incubatorHelpers, work: INCUBATOR_WORK, pane: LAB_PANE_ID }
