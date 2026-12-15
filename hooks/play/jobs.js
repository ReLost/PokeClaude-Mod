// The jobs mons from your Box do in play, as the dig at the Ruins of Alph and the garden's roles
// share them: which mons may help at one, a mon helping at one job at a time; how its helpers are
// picked, taking turns, by hand, or none; a helper picked or moved on as it evolves; and its
// register of the kinds in your Box. hooks/jobs.js keeps the helpers' turns and gifts; each job's
// own file keeps its save and its words.
import { dexKey } from '../dex.js'
import { GIFT_MOST } from '../jobs.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { boxNames, inBox, isAway, isFainted, isGone, isHealing } from '../status.js'
import { partyList } from '../team.js'
import { EVOLVED_KEY, MON_KEY, STATS_KEY } from '../storekeys.js'

export const JOB_MODES = ['auto', 'manual', 'none']

// The mon on show in the session that picked last, while another session is open to show it, which
// no job takes
export async function readShownLast($) {
  S.shownLast = S.sessionsOpen.length > 1 ? await $.store.get(MON_KEY) : null
}
// The mon working at a job now, each job's under its name, so another job leaves it be
export function setWorking(job, name) {
  S.jobWorkers = { ...S.jobWorkers, [job]: name }
}
// Each job's helpers as this session last read them, so of two jobs wanting one mon, the one that
// picked it by hand keeps it, else the one it worked at last, the same in every session whichever
// job settled first
const jobStates = {}
export const registerJob = (job, stateOf) => void (jobStates[job] = stateOf)
const lastWorked = (job, name) => jobStates[job]?.()?.helpers?.[name]?.at ?? -Infinity
const handPicked = (job, name) => {
  const state = jobStates[job]?.()
  return state?.auto === false && state.helper === name
}
// Of two that worked it as long ago, or never, the job first by name, but for the dojo's trainee,
// which keeps no helpers of its own, giving way to any job
const TRAINEE_JOB = 'dojo-trainee'
const keepsIt = (other, job, name) => {
  if (handPicked(other, name) !== handPicked(job, name)) return handPicked(other, name)
  const [theirs, ours] = [lastWorked(other, name), lastWorked(job, name)]
  return theirs > ours || (theirs === ours && (job === TRAINEE_JOB || (other !== TRAINEE_JOB && other < job)))
}
const workingElsewhere = (job, name) => Object.entries(S.jobWorkers).some(([other, worker]) => other !== job && worker === name && keepsIt(other, job, name))

// A mon that may help at a job: of its kinds, in your Box, out of your party, off the show here, in
// the session that picked last, and in every session open that marks its mon, no buddy, not kept on the Ranch, neither given to an agent type
// nor out working for a subagent, neither fainted nor healing, neither asked for nor away at the Lab,
// and not working at another job
const mayHelp = (job, core, name, party = partyList()) =>
  core.can(name) && !party.includes(name) && name !== S.mon && name !== S.shownLast && !S.shownElsewhere.includes(name) && !S.buddies.some((b) => b.name === name) && name !== S.ranchKept && !Object.values(S.partyAgents).includes(name) && !S.crew.some((m) => m.mon === name) && !isFainted(name) && !isHealing(name) && name !== S.labAsking && !isAway(name) && !workingElsewhere(job, name)
export function helpersOf(job, core) {
  const party = partyList()
  return boxNames()
    .filter((name) => mayHelp(job, core, name, party))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)) || a.localeCompare(b))
}
// The helper picked while it may help; one gone to your party or the show helps again once back.
// The party, worked out once, may be given by one asking for several jobs at once.
const inTheBox = (name) => inBox(name) && !isGone(name)
export const pickedOf = (job, core, state, party) => (state.helper && inTheBox(state.helper) && mayHelp(job, core, state.helper, party) ? state.helper : null)
// A job's helper as it stands: the one working, and the one it holds from the other jobs, the one
// working or one picked by hand, resting or not
export function standingOf(job, core, state, party) {
  const picked = pickedOf(job, core, state, party)
  const working = picked && !core.isResting(state, picked, S.nowMs) ? picked : null
  return { working, held: state.auto ? working : picked }
}
// A job's roles as they stand, those at work given and each role's { job, core, state } as of(role)
// gives it: the one working in each, none in a role not at work; each role holding its own from the
// other jobs, the one working or one picked by hand, and none while not at work; and the names
// resting in the roles at work, as one string
export function rolesStanding(roles, atWork, of) {
  const party = atWork.length > 0 ? partyList() : []
  const working = {}
  const resting = []
  for (const role of roles) {
    const { job, core, state } = of(role)
    const { working: worker, held } = atWork.includes(role) ? standingOf(job, core, state, party) : {}
    working[role] = worker ?? null
    setWorking(job, held ?? null)
    if (atWork.includes(role)) resting.push(...Object.keys(state.helpers).filter((name) => core.isResting(state, name, S.nowMs)))
  }
  return { working, resting: resting.join() }
}
// How the helpers are picked: taking turns by themselves, by hand, or none at all, as one picked by
// hand that left your Box for good has them take turns again
export const modeOf = (state) => (state.auto || (state.helper && !inTheBox(state.helper)) ? 'auto' : state.helper ? 'manual' : 'none')
// Whether a mon is in your Box as saved, neither dead nor run away, so one evolved, traded or
// released in another session meanwhile counts as it stands there; one evolving counts as the kind
// it becomes, its record moved before the jobs' picks are; every one with the Box unread
export async function savedBox($) {
  const stats = await $.store.get(STATS_KEY)
  const evolved = await $.store.get(EVOLVED_KEY)
  const read = stats != null && typeof stats === 'object'
  const kept = (name) => Boolean(stats[name]) && typeof stats[name] === 'object' && !stats[name].dead && !stats[name].ranAway
  return (name) => !read || kept(name) || (typeof evolved?.[name] === 'string' && kept(evolved[name]))
}
// The state with one picked by hand that left your Box as saved for good taking turns again, the
// Box as savedBox gives it
export const turnsAgain = (state, inSave) => (!state.auto && state.helper && !inSave(state.helper) ? { ...state, auto: true } : state)
// One picked by hand that can't work now, in your party, on show, at the Lab, kept on the Ranch, at
// another job, or down, to work again once it can
export const awayOf = (job, core, state) => (modeOf(state) === 'manual' && !pickedOf(job, core, state) ? state.helper : null)

// The state with a helper picked by hand, or none, or null as it was or with one that can't help now
export const withPick = (state, name, helping) => (!name || helping.includes(name)) && (state.helper !== name || state.auto) ? { ...state, helper: name, auto: false } : null
// The state with the helpers picked so: taking turns, one stepping in at once; by hand, the one picked
// kept, else the next rested, else the first, resting, while one may help; or null as it was
export function withMode(job, core, state, mode, helping) {
  if (mode === 'manual' && helping.length === 0) return null
  const kept = modeOf(state) === 'manual' ? state.helper : pickedOf(job, core, state)
  const next = mode === 'auto' ? core.rotated({ ...state, auto: true }, helping, S.nowMs) : { ...state, auto: false, helper: kept ?? core.nextHelper(state, helping, S.nowMs) ?? helping[0] ?? null }
  return next.auto !== state.auto || next.helper !== state.helper ? next : null
}
// A helper evolved works on as what it became, its work and its pick with it, unless its new kind
// already did more on its own; null with nothing to move
export function movedOn(core, state, from, into) {
  if (state.helper !== from && !state.helpers[from]) return null
  const { [from]: moved, ...helpers } = state.helpers
  const stays = !moved || !core.can(into) || (helpers[into]?.total ?? 0) > moved.total
  // The one picked by hand become a kind the job has no place for, the rest take turns
  if (state.helper === from && !core.can(into)) return { ...state, helper: null, auto: true, helpers }
  return { ...state, helper: state.helper === from ? into : state.helper, helpers: stays ? helpers : { ...helpers, [into]: moved } }
}

// The register: each kind of the job in your Box, in the register's order, with its gifts, its rank,
// how much it did, and whether it works, rests, or is away from the job
export function registerOf(core, state, helping, working) {
  const kinds = Object.keys(core.kinds)
  return boxNames()
    .filter(core.can)
    .sort((a, b) => kinds.indexOf(dexKey(a)) - kinds.indexOf(dexKey(b)) || a.localeCompare(b))
    .map((name) => ({ name, gifts: core.giftsOf(name), rank: core.rankOf(state, name).name, total: state.helpers[name]?.total ?? 0, working: name === working, resting: core.isResting(state, name, S.nowMs), away: !helping.includes(name) }))
}
export const kindsFound = (register) => new Set(register.map((entry) => dexKey(entry.name))).size
// The register sorted by a gift, best first, by knack, each knack's kinds together, or by work done,
// most first; kinds alike, and the register unsorted, in the register's order
export const REGISTER_SORTS = ['dex', 'power', 'stamina', 'rest', 'knack', 'rank']
export function sortedBy(register, by, knacks) {
  const sorts = { power: (entry) => -entry.gifts.power, stamina: (entry) => -entry.gifts.stamina, rest: (entry) => -entry.gifts.rest, knack: (entry) => knacks.indexOf(entry.gifts.knack), rank: (entry) => -entry.total }
  return sorts[by] ? [...register].sort((a, b) => sorts[by](a) - sorts[by](b)) : register
}

// A helper's strength as a short bar, and a gift as dots
const STRENGTH_BAR = 5
export function strengthBar(share) {
  const full = Math.max(1, Math.ceil(share * STRENGTH_BAR))
  return '▰'.repeat(full) + '▱'.repeat(STRENGTH_BAR - full)
}
export const dots = (n) => '▰'.repeat(n) + '▱'.repeat(GIFT_MOST - n)
// A register in its parts, { marks, entries: [{ lines, working }], missing }, in words, and drawn:
// what its marks mean dim, each kind's lines, the one working now in a frame of its own so its gifts
// show at a glance, and what's still to find
export const registerText = ({ marks, entries, missing }) => [marks, ...entries.flatMap((entry) => entry.lines), ...missing]
const WORKING_FRAME = 'suggestion'
export function registerRows({ Box, Text }, { marks, entries, missing }) {
  const lines = (list) => list.map((line) => Text({ children: [line] }))
  const rows = entries.flatMap((entry) => (entry.working ? [Box({ flexDirection: 'column', borderStyle: 'round', borderColor: WORKING_FRAME, paddingX: 1, children: lines(entry.lines) })] : lines(entry.lines)))
  return [Text({ dimColor: true, children: [marks] }), ...rows, ...lines(missing)]
}
// A helper as its radio button names it, 😴 while it rests
export const helperLabel = (helper) => nameOf(helper.name) + (helper.resting ? ' 😴' : '')
