// The Pokémon Center's helpers as the save keeps them: a healing mon from your Box helping Nurse Joy
// out of Cozy mode, taking turns, picked by hand, or none, tiring by the work it helps through and
// resting; a turn's work by it; a mon taken to the Center back sooner and every other job's helpers
// resting sooner while it helps; and the helpers in words, as the Party tab and /pokemon joy tell them.
import { CENTER_JOBS, CENTER_KNACKS, CENTER_ROLES, centerWorkOf, healPace, restPace } from '../centerwork.js'
import { t } from '../i18n.js'
import { easeRest } from '../jobs.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { roleFold } from './folds.js'
import { helpersOf, movedOn, readShownLast, registerJob, rolesStanding } from './jobs.js'
import { isRolePress, roleCommand, roleView } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, roleWorked, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { tabChangedAlone } from './panes.js'
import { PARTY_PANE_ID } from './paneids.js'
import { restoreSettled } from './saving.js'
import { CENTER_WORK_CLAIM_KEY, CENTER_WORK_KEY } from '../storekeys.js'

const jobName = (role) => 'center-' + role
// The mons that may help: of its kinds, in your Box, out of your party, and the rest play/jobs.js asks
const healers = (role = 'normal') => helpersOf(jobName(role), CENTER_JOBS[role])
for (const role of CENTER_ROLES) registerJob(jobName(role), () => S.centerWork?.roles[role])

// Whether the helpers help: once the Party tab is open, with its 🏥 Center, and out of Cozy mode,
// which sets the Party tab aside
export const centerOn = () => !S.cozy && isOpen('collection')

// The helpers' work as saved, kept as this session last read it
export async function readCenterWork($) {
  return readWork($, CENTER_WORK)
}

// The one helping as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none in Cozy mode; every other job's helpers resting as much sooner as it
// has them, and the Party tab drawn again as it changes or rests
const roleOf = (role) => ({ job: jobName(role), core: CENTER_JOBS[role], state: S.centerWork?.roles[role] })
export function settleCenter() {
  const { working, resting } = rolesStanding(CENTER_ROLES, S.centerWork && centerOn() ? CENTER_ROLES : [], roleOf)
  easeRest(working.normal ? restPace(S.centerWork.roles.normal, working.normal) : 1)
  if (working.normal === S.centerWorking && resting === S.centerResting) return
  S.centerWorking = working.normal
  S.centerResting = resting
  tabChangedAlone(PARTY_PANE_ID)
}
// The one helping Nurse Joy now, or null
export const centerHelperNow = () => (centerOn() ? S.centerWorking : null)
// How many times as fast a mon taken to the Center is back on its feet, 1 with none helping
export const centerHealPace = () => (centerHelperNow() ? healPace(S.centerWork.roles.normal, S.centerWorking) : 1)

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const CENTER_WORK = { name: 'centerWork', key: CENTER_WORK_KEY, claimKey: CENTER_WORK_CLAIM_KEY, of: centerWorkOf, settle: settleCenter }
function changeCenterWork($, change) {
  return changeWork($, CENTER_WORK, change)
}

// A turn's end, its work's time given: the one helping tiring by it, the next stepping in as it does,
// and the work saved; a rank it reached told in the Journal
export async function centerTurn($, workMs) {
  if (!(workMs > 0) || !centerOn() || healers().length === 0 || !(await restoreSettled($))) return
  await readShownLast($)
  const worked = await roleWorked($, CENTER_JOB, { role: 'normal', amount: workMs })
  if (worked?.risen) note($, 'quest', '🏥 ' + t('{name} rises to {rank} at the Pokémon Center!', { name: nameOf(worked.name), rank: t(worked.risen.name) }))
}

// A helper evolved helps on as what it became
export async function centerMoved($, from, into) {
  await changeCenterWork($, (work) => withRole(work, 'normal', movedOn(CENTER_JOBS.normal, work.roles.normal, from, into)))
}

// The helpers as the Party tab shows them, as play/jobroles.js has a role's view
export async function centerRoles($) {
  await readCenterWork($)
  return CENTER_ROLES.map((role) => roleView({ job: jobName(role), core: CENTER_JOBS[role], state: S.centerWork.roles[role], role, helping: healers(role), working: S.centerWorking ?? null }))
}

// The helpers as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of two
const KNACKS = { heal: '🏥 Healing', rest: "💤 Helpers' rest" }
export const CENTER_BOARD = {
  prefix: 'party-joy',
  cores: CENTER_JOBS,
  roles: {
    normal: {
      icon: '🏥',
      name: "Nurse Joy's helpers",
      does: "A mon you take to the Pokémon Center is back on its feet sooner, and every other job's helpers rest sooner.",
      acts: 'Helping Nurse Joy now: {name} {bar}',
      could: 'A healing mon in your Box, out of your party, could help Nurse Joy: Chansey, Clefairy, Jigglypuff, Snubbull, or Miltank, and their kin.',
      register: "📒 Healers' register {n}/{all}",
      missing: '{n} more healing kinds still to find for the register.',
      missingOne: 'One more healing kind still to find for the register.',
      powerMark: '💗',
      staminaMark: '🍬',
      marks: '💗 care · 🍬 patience · 😴 rest · 🎯 knack',
      sorts: { power: '💗 Care', stamina: '🍬 Patience', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: CENTER_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from the Pokémon Center; it helps again once it can.',
    stepsIn: 'A helper steps in with the next turn.',
    resting: '{name} is resting; Nurse Joy does without meanwhile.',
    awayShort: 'away from the Pokémon Center',
    keeps: '{name} keeps to the Pokémon Center now, resting as it tires.',
    helps: '{name} helps Nurse Joy now.',
    cannot: "{mon} can't help Nurse Joy now: a healing mon in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon joy <mon> picks one by hand, /pokemon joy none does without.',
      manual: '✋ Picked by hand; /pokemon joy auto has them take turns, /pokemon joy none does without.',
      none: '🚫 No helper: /pokemon joy auto has them take turns, or /pokemon joy <mon> picks one.',
    },
  },
}

// The helpers' job as play/jobwork.js picks them and presses for them
const CENTER_JOB = { board: CENTER_BOARD, roles: CENTER_ROLES, cores: CENTER_JOBS, jobName, helping: healers, work: CENTER_WORK, pane: PARTY_PANE_ID }

// The Party tab's one fold, the helpers' register
const centerFolds = () => Object.fromEntries(CENTER_ROLES.map((role) => [role, roleFold('centerRegisterOpen', role)]))

// The helpers' presses in the Party tab: picked so, one picked, their register folded, or sorted
export const isCenterPress = (key) => isRolePress(CENTER_BOARD, key)
export async function pressCenterTab($, key) {
  if (!centerOn()) return
  return pressHelpers($, CENTER_JOB, key, { folds: centerFolds(), sortKey: 'centerRegisterSort' })
}
// /pokemon joy: Nurse Joy's helpers, how they're picked, one picked by hand, or their register
export async function joyCommand($, typed) {
  const acts = { view: async () => (await centerRoles($))[0], setMode: (mode) => setHelperMode($, CENTER_JOB, 'normal', mode), pick: (name) => pickHelper($, CENTER_JOB, 'normal', name) }
  return roleCommand(CENTER_BOARD, 'normal', { asked: typed.toLowerCase(), typed }, acts)
}
