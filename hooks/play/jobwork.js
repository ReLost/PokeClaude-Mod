// The helpers' work of a job as the garden's, the incubator's, the readers', and the couriers' share it: their work
// saved by one session at a time, a turn's work in a role, a helper picked by hand, how they're picked, and their presses in
// a tab. A job gives its own: its board, roles, cores, each role's job name, the mons that may help
// in a role, its work as saved, and its tab.
import { S } from '../state.js'
import { flipFold } from './folds.js'
import { JOB_MODES, readShownLast, savedBox, turnsAgain, withMode, withPick } from './jobs.js'
import { rolePress } from './jobroles.js'
import { panesChanged, tabChangedAlone } from './panes.js'
import { claimedAsRead, restoreSettled } from './saving.js'

// The work as change makes it of the work as saved, saved under its claim while still as read, so a
// pick another session saved meanwhile stays, and only if it differs; change's null leaves it as it
// is, but with firstWrite, the garden's, and none saved yet, it's written down at once. The work
// saved, or as it stands; null while a backup is being written back, or with the claim lost twice.
// The work given as { name, key, claimKey, of, settle, firstWrite }: kept in S under name, in the
// save under key and its claim under claimKey; of makes it sound as saved, settle settles its helpers
// by it. A session's changes to a work go one at a time, as its own claim holds for each, so two at
// once never write over each other.
const WORK_TRIES = 2
const writes = new Map()
export function changeWork($, work, change) {
  const run = (writes.get(work.name) ?? Promise.resolve()).then(() => changeNow($, work, change))
  writes.set(work.name, run.catch(() => null))
  return run
}
async function changeNow($, work, change) {
  const { name, key, claimKey, settle, firstWrite = false } = work
  if (!(await restoreSettled($))) return null
  for (let tries = 0; tries < WORK_TRIES; tries++) {
    const raw = await readWork($, work)
    const next = change(S[name]) ?? (firstWrite && raw == null ? S[name] : null)
    if (!next || (raw != null && JSON.stringify(next) === JSON.stringify(S[name]))) return S[name]
    if (await claimedAsRead($, claimKey, key, raw)) {
      S[name] = next
      settle()
      await $.store.set(key, next)
      return next
    }
  }
  return null
}
// A work as saved read anew into S, sound, its helpers settled by it; as saved
export async function readWork($, { name, key, of, settle }) {
  const raw = await $.store.get(key)
  S[name] = of(raw)
  settle()
  return raw
}
// The work with a role's state as given, or null for none
export const withRole = (work, role, state) => (state ? { ...work, roles: { ...work.roles, [role]: state } } : null)
// A turn's work in a job's role, so much of it: its helper at it tiring by it, the next stepping in as
// it does, more making the rest of the work of it, and the work saved. more is given the work with
// the role's state, the one at it, and how far it went at its pace, and answers { work, ...told }.
// The one that worked as { name, state, paced, risen, ...told }: its role's state as it stood, the
// work it did at its pace, and the rank it reached or null; or null with none at it or the work not
// saved. The mon on show in another session is read first, as no job takes it.
export async function roleWorked($, job, { role, amount, more = null }) {
  await readShownLast($)
  const core = job.cores[role]
  // Only mons of your Box as saved, as one evolved in another session meanwhile is no longer
  const inSave = await savedBox($)
  let worked = null
  const saved = await changeWork($, job.work, (work) => {
    // Each try anew, as one lost to another session's write saved none of it
    worked = null
    const state = turnsAgain(work.roles[role], inSave)
    const helping = job.helping(role).filter(inSave)
    const name = core.workerOf(state, helping, S.nowMs)
    if (!name) return null
    const done = core.workOn(state, amount, { helping, now: S.nowMs })
    const next = withRole(work, role, done.state)
    const made = more ? more(next, name, done.done - (amount - done.paced)) : { work: next }
    worked = { ...made, name, state, paced: done.paced }
    return made.work
  })
  if (!saved || !worked) return null
  const { work, ...told } = worked
  const rank = core.rankOf(saved.roles[role], worked.name)
  return { ...told, risen: rank !== core.rankOf(worked.state, worked.name) ? rank : null }
}

// A helper picked by hand in a role, or none; one that can't help now changes nothing
export async function pickHelper($, job, role, name) {
  if (!job.roles.includes(role) || !(await restoreSettled($))) return null
  let may = false
  const held = JSON.stringify(S.jobWorkers)
  await changeWork($, job.work, (work) => {
    const helping = job.helping(role)
    may = !name || helping.includes(name)
    return withRole(work, role, withPick(work.roles[role], name, helping))
  })
  heldChanged(job, held)
  return may ? name : null
}
// The job's tab drawn again, and every tab with it when the mons the jobs hold changed, as the other
// jobs' tabs offer a mon one now holds, or one let go
function heldChanged(job, held) {
  if (JSON.stringify(S.jobWorkers) !== held) panesChanged()
  else tabChangedAlone(job.pane)
}
// How a role's helpers are picked: taking turns, by hand, or none
export async function setHelperMode($, job, role, mode) {
  if (!job.roles.includes(role) || !JOB_MODES.includes(mode)) return
  if (mode === 'none') return pickHelper($, job, role, null)
  const held = JSON.stringify(S.jobWorkers)
  await changeWork($, job.work, (work) => withRole(work, role, withMode(job.jobName(role), job.cores[role], work.roles[role], mode, job.helping(role))))
  heldChanged(job, held)
}

// A press of the job's in its tab: its helpers picked so, one picked, a register folded, one fold of
// folds, the tab's, open at a time, or sorted, as S keeps the sorts under sortKey
export async function pressHelpers($, job, key, { folds, sortKey }) {
  const press = rolePress(job.board, key)
  if (press?.what === 'mode') return setHelperMode($, job, press.role, press.value)
  if (press?.what === 'help') return pickHelper($, job, press.role, press.value || null)
  if (press?.what === 'fold') await flipFold($, folds, press.role)
  if (press?.what === 'sort' && job.board.sorts.includes(press.value)) S[sortKey] = { ...S[sortKey], [press.role]: press.value }
  tabChangedAlone(job.pane)
}
