// The garden's helpers as the save keeps them: three roles at once, watering, picking the seeds, and
// pollinating, each with its helpers from the Box taking turns, picked by hand, or none, tiring by
// the waterings they work through and resting; the berries picked, which grow the garden its beds;
// and the helpers in words, as the Garden tab and /pokemon garden tell them.
import { ROLE_JOBS, ROLES, gardenWorkOf, KNACK_NAMES } from '../gardenwork.js'
import { itemName } from '../i18n.js'
import { S } from '../state.js'
import { helpersOf, JOB_MODES, movedOn, REGISTER_SORTS, registerJob, rolesStanding, withMode, withPick } from './jobs.js'
import { roleView } from './jobroles.js'
import { tabChanged, tabChangedAlone } from './panes.js'
import { GARDEN_PANE_ID } from './paneids.js'
import { claimedAsRead, restoreSettled } from './saving.js'
import { GARDEN_WORK_CLAIM_KEY, GARDEN_WORK_KEY } from '../storekeys.js'
import { savedGarden } from '../garden.js'
import { isOpen } from '../trainerlevel.js'
import { isHot, isRaining, isSnowing, seasonOf } from '../weather.js'
import { asleepAt } from '../rooms.js'
import { SPRITES } from '../frames.js'
import { isOnStage } from '../wild.js'
import { stageOf } from '../garden.js'
import { guestAt } from '../gardenguests.js'
import { goldSilver } from '../johto.js'

export const GARDEN_MODES = JOB_MODES
const jobName = (role) => 'garden-' + role
// The mons that may help in a role: of its kinds, in your Box, out of your party, and the rest
// play/jobs.js asks
export const roleHelpers = (role) => helpersOf(jobName(role), ROLE_JOBS[role])

// Whether the garden grows: once its level opens it, and not in Cozy mode, which sets it aside
export const gardenOn = () => !S.cozy && isOpen('garden')

// The helpers' work as saved, kept as this session last read it; with none saved yet, its berries
// picked as the garden as saved has its beds
export async function readGardenWork($) {
  const raw = await $.store.get(GARDEN_WORK_KEY)
  S.gardenWork = gardenWorkOf(raw, Number.isFinite(raw?.picked) ? null : await savedGarden($))
  settleGardenHelpers()
  return raw
}
// The season and the weather over a garden, as garden.js weighs them
export const weatherNow = (garden) => ({ season: seasonOf(S.nowMs), beds: garden.plots.length, rain: isRaining(), snow: isSnowing(S.nowMs), hot: isHot() })
// The wild visitor at the garden now, of the kinds it may have, at its first bed in flower or ripe,
// as { mon, flies, bed }, or null: none this while, or nothing in flower
const mayVisit = (guest) => (!guest.johto || goldSilver()) && Boolean(SPRITES[guest.mon])
export function guestNow(garden = S.garden) {
  const bed = gardenOn() && garden ? garden.plots.findIndex((plot) => stageOf(plot) >= 3) : -1
  const guest = bed === -1 ? null : guestAt(S.nowMs, mayVisit)
  return guest ? { mon: guest.mon, flies: Boolean(guest.flies), bed } : null
}
// Whether the Spearow that snatched a berry still circles the garden
export const spearowNow = () => S.nowMs < S.gardenSpearowUntil
// Your mon on the garden's bench while it isn't battling, asleep at night as in your room, or null
export const benchNow = () => (SPRITES[S.mon] && !isOnStage(S.wild) ? { name: S.mon, variant: S.variant === 'shiny' ? 'shiny' : 'default', asleep: asleepAt(new Date(S.nowMs).getHours()) } : null)

// The roles at work: the seed picker's only while auto garden plants, as you plant by hand without it
export const rolesAtWork = () => ROLES.filter((role) => role !== 'grass' || S.autoGarden)
for (const role of ROLES) registerJob(jobName(role), () => S.gardenWork?.roles[role])

// The helper working in each role as what may help changes, the roles in turn so one mon of two
// roles' kinds works the first only; each role holding the one working, or one picked by hand while
// it rests too, so no other job takes it meanwhile; none held while the garden is shut, nor by a
// role waiting. The Garden tab drawn again as a helper changes or rests, the rain or the heat
// starts or stops over it, the season turns, your mon on the bench changes, nods off, or leaves it
// for a battle, or a visitor or the Spearow comes or goes.
export function settleGardenHelpers() {
  const atWork = S.gardenWork && gardenOn() ? rolesAtWork() : []
  const { working, resting: rested } = rolesStanding(ROLES, atWork, (role) => ({ job: jobName(role), core: ROLE_JOBS[role], state: S.gardenWork?.roles[role] }))
  // The sky over the garden weighed only while it grows, none shown with it shut
  const sky = gardenOn() ? JSON.stringify([isRaining(), isSnowing(S.nowMs), isHot(), seasonOf(S.nowMs), benchNow(), guestNow(), spearowNow()]) : ''
  if (ROLES.every((role) => working[role] === S.gardenWorking[role]) && sky === S.gardenSky && rested === S.gardenResting) return
  S.gardenWorking = working
  S.gardenSky = sky
  S.gardenResting = rested
  tabChanged(GARDEN_PANE_ID)
}

// Of two sessions writing the helpers' work at once, one does; the other tries once more, from the
// work as the first saved it. change makes the work anew of the work as saved, saved under its claim
// while still as read, and only if it differs; change's null leaves it as it is, but with none
// saved yet the berries picked are written down at once, so the beds the garden has stay. Null
// while a backup is being written back, or with the claim lost twice. This session's changes go
// one at a time, as its own claim holds for each, so two at once never write over each other.
const WORK_TRIES = 2
let workWrites = Promise.resolve()
export function changeGardenWork($, change) {
  const run = workWrites.then(() => changeWorkNow($, change))
  workWrites = run.catch(() => null)
  return run
}
async function changeWorkNow($, change) {
  if (!(await restoreSettled($))) return null
  for (let tries = 0; tries < WORK_TRIES; tries++) {
    const raw = await readGardenWork($)
    const next = change(S.gardenWork) ?? (raw == null ? S.gardenWork : null)
    if (!next || (raw != null && JSON.stringify(next) === JSON.stringify(S.gardenWork))) return S.gardenWork
    if (await claimedAsRead($, GARDEN_WORK_CLAIM_KEY, GARDEN_WORK_KEY, raw)) {
      S.gardenWork = next
      settleGardenHelpers()
      await $.store.set(GARDEN_WORK_KEY, next)
      return next
    }
  }
  return null
}
const withRole = (work, role, state) => (state ? { ...work, roles: { ...work.roles, [role]: state } } : null)

// A turn's waterings worked through by the helpers in each role, the roles in turn, a mon that
// worked one no helper in those after: the one working tires, the next steps in as it does; and the
// one that worked in each role, as the waterings found them
export function workedThrough(work, drops, now) {
  const workers = {}
  const roles = { ...work.roles }
  const taken = new Set()
  for (const role of rolesAtWork()) {
    const helping = roleHelpers(role).filter((name) => !taken.has(name))
    workers[role] = ROLE_JOBS[role].workerOf(work.roles[role], helping, now)
    roles[role] = drops > 0 ? ROLE_JOBS[role].workOn(work.roles[role], drops, { helping, now }).state : work.roles[role]
    // The one that worked, and one picked by hand, are no helpers in the roles after
    for (const name of [workers[role], roles[role].auto ? null : roles[role].helper]) if (name) taken.add(name)
  }
  return { work: { ...work, roles }, workers }
}

// A helper picked by hand in a role, or none; one that can't help now changes nothing
export async function pickGardenHelper($, role, name) {
  if (!ROLES.includes(role) || !(await restoreSettled($))) return null
  let may = false
  await changeGardenWork($, (work) => {
    const helping = roleHelpers(role)
    may = !name || helping.includes(name)
    return withRole(work, role, withPick(work.roles[role], name, helping))
  })
  tabChangedAlone(GARDEN_PANE_ID)
  return may ? name : null
}
// How a role's helpers are picked: taking turns, by hand, or none
export async function setGardenMode($, role, mode) {
  if (!ROLES.includes(role) || !GARDEN_MODES.includes(mode)) return
  if (mode === 'none') return pickGardenHelper($, role, null)
  if (!(await restoreSettled($))) return
  await changeGardenWork($, (work) => withRole(work, role, withMode(jobName(role), ROLE_JOBS[role], work.roles[role], mode, roleHelpers(role))))
  tabChangedAlone(GARDEN_PANE_ID)
}
// A helper evolved helps on as what it became in every role it was in
export async function gardenMoved($, from, into) {
  if (!isOpen('garden') || !(await restoreSettled($))) return
  await changeGardenWork($, (work) => {
    const roles = Object.fromEntries(ROLES.map((role) => [role, movedOn(ROLE_JOBS[role], work.roles[role], from, into) ?? work.roles[role]]))
    return ROLES.some((role) => roles[role] !== work.roles[role]) ? { ...work, roles } : null
  })
}

// The roles as the Garden tab shows them, each as play/jobroles.js has a role's view
export async function gardenRoles($) {
  await readGardenWork($)
  const work = S.gardenWork
  return ROLES.map((role) => roleView({ job: jobName(role), core: ROLE_JOBS[role], state: work.roles[role], role, helping: roleHelpers(role), working: S.gardenWorking[role] ?? null, waiting: !rolesAtWork().includes(role) }))
}

// Each role's sign and name, what it does, the one at it now, what could help, its register's head and
// the kinds it still misses, and its power and stamina as its own work has them: their marks, the
// register's line of what each mark means, and the register's sort buttons
export const ROLE_WORDS = {
  water: {
    icon: '💧',
    name: 'Watering',
    does: "The plots grow faster, the helper's favorite berry faster still.",
    acts: 'Watering now: {name} {bar}',
    could: 'A Water mon in your Box, out of your party, could water the garden.',
    register: "📒 Waterers' register {n}/{all}",
    missing: '{n} more Water kinds still to find for the register.',
    missingOne: 'One more Water kind still to find for the register.',
    powerMark: '💧',
    staminaMark: '🪣',
    marks: '💧 watering power · 🪣 water supply · 😴 rest · 🎯 favorite',
    sorts: { power: '💧 Watering power', stamina: '🪣 Water supply' },
  },
  grass: {
    icon: '🌱',
    name: 'Seeds',
    does: "Auto garden plants rarer berries more often, and the helper's favorite twice as often.",
    acts: 'Picking the seeds now: {name} {bar}',
    could: "A Grass mon in your Box, out of your party, could pick the garden's seeds.",
    register: "📒 Seed pickers' register {n}/{all}",
    missing: '{n} more Grass kinds still to find for the register.',
    missingOne: 'One more Grass kind still to find for the register.',
    powerMark: '🔍',
    staminaMark: '🌿',
    marks: '🔍 eye for seeds · 🌿 patience · 😴 rest · 🎯 favorite',
    sorts: { power: '🔍 Eye for seeds', stamina: '🌿 Patience' },
  },
  bug: {
    icon: '🐝',
    name: 'Pollinating',
    does: "A ripe plot gives twice its berries now and then, more often of the helper's favorite.",
    acts: 'Pollinating now: {name} {bar}',
    could: 'A Bug mon in your Box, out of your party, could pollinate the garden.',
    register: "📒 Pollinators' register {n}/{all}",
    missing: '{n} more Bug kinds still to find for the register.',
    missingOne: 'One more Bug kind still to find for the register.',
    powerMark: '🐝',
    staminaMark: '🦋',
    marks: '🐝 pollinating power · 🦋 wings · 😴 rest · 🎯 favorite',
    sorts: { power: '🐝 Pollinating power', stamina: '🦋 Wings' },
  },
}

// The garden's roles as play/jobroles.js shows them: its presses, each role's core and words, the
// garden's own words, and its register's sorts and favorite berries
const KNACK_ORDER = Object.keys(KNACK_NAMES)
export const GARDEN_BOARD = {
  prefix: 'garden',
  cores: ROLE_JOBS,
  roles: ROLE_WORDS,
  sorts: REGISTER_SORTS,
  knackOrder: KNACK_ORDER,
  knackOf: (entry) => itemName(KNACK_NAMES[entry.gifts.knack]),
  words: {
    waiting: 'Seed picking waits for auto garden; you plant by hand now.',
    away: '{name} is away from the garden; it helps again once it can.',
    stepsIn: 'A helper steps in with the next watering.',
    resting: '{name} is resting; the garden does without meanwhile.',
    awayShort: 'away from the garden',
    keeps: '{name} keeps to the garden now, resting as it tires.',
    helps: '{name} helps in the garden now.',
    cannot: "{mon} can't help in that role now: a mon of the role's type in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon garden {role} <mon> picks one by hand, /pokemon garden {role} none does without.',
      manual: '✋ Picked by hand; /pokemon garden {role} auto has them take turns, /pokemon garden {role} none does without.',
      none: '🚫 No helper: /pokemon garden {role} auto has them take turns, or /pokemon garden {role} <mon> picks one.',
    },
  },
}
