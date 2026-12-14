// The dojo's training partners as the save keeps them: a Fighting mon from your Box sparring by the
// gym out of Cozy mode, taking turns, picked by hand, or none, tiring by the work it spars through
// and resting; its trainee, a mon of your Box picked by hand or the lowest level one first, growing a
// little with each of your turns while one spars, never as far as evolving; the dojo as the Gyms tab
// draws it, and in words, as the terminal's tab and /pokemon dojo tell it.
import { buttonsClient, FRAME_GREY, radioButtons } from '../clients.js'
import { dojoRoom, DOJO_SIZE, ROUND_S, sparringSvg } from '../dojo-art.js'
import { DOJO_JOBS, DOJO_KNACKS, DOJO_ROLES, dojoKnackOf, dojoWorkOf, friendshipCap, TRAINING_FRIENDSHIP, trainingCap, trainingXp, trainingXpMost } from '../dojowork.js'
import { t } from '../i18n.js'
import { variantOf } from '../ranch.js'
import { levelAt, MAX_LEVEL } from '../levels.js'
import { levelOf, nameOf, xpOf } from '../records.js'
import { S } from '../state.js'
import { inBox, isGone } from '../status.js'
import { isOpen } from '../trainerlevel.js'
import { skyOf } from '../weather.js'
import { roleFold } from './folds.js'
import { trainedXp } from './growth.js'
import { helpersOf, movedOn, readShownLast, registerJob, rolesStanding, setWorking } from './jobs.js'
import { isRolePress, roleCommand, roleSection, roleView, roleWords } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, roleWorked, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { roomLayers, tabChangedAlone } from './panes.js'
import { GYMS_PANE_ID } from './paneids.js'
import { restoreSettled } from './saving.js'
import { DOJO_WORK_CLAIM_KEY, DOJO_WORK_KEY } from '../storekeys.js'

const jobName = (role) => 'dojo-' + role
// The trainee picked by hand while it's still yours, or null for the lowest level first: one gone
// for good, released, traded, or lost, leaves the lowest level first
const pickedTrainee = () => {
  const picked = S.dojoWork?.trainee ?? null
  return picked && inBox(picked) && !isGone(picked) ? picked : null
}
// The mons that may spar: of its kinds, in your Box, out of your party, and the rest play/jobs.js
// asks; the trainee picked by hand trains rather than spars while another can, unless it's the
// partner picked by hand too, which spars, the lowest level one training meanwhile
function partners(role = 'fighting') {
  const may = helpersOf(jobName(role), DOJO_JOBS[role])
  const picked = pickedTrainee()
  const state = S.dojoWork?.roles[role]
  const sparsByHand = state?.auto === false && state.helper === picked
  const others = may.filter((name) => sparsByHand || name !== picked)
  return others.length > 0 ? others : may
}
for (const role of DOJO_ROLES) registerJob(jobName(role), () => S.dojoWork?.roles[role])
// The trainee as a job of its own, so the one picked by hand, while it trains, keeps to the dojo
// as one picked by hand for another job keeps to it
const traineeJob = () => {
  const picked = pickedTrainee()
  return { auto: !picked, helper: picked, helpers: {} }
}
registerJob('dojo-trainee', traineeJob)

// Whether the dojo trains: once the Gyms tab is open, and out of Cozy mode, which sets the gyms aside
export const dojoOn = () => !S.cozy && isOpen('gyms')

// The partners' work as saved, kept as this session last read it
export async function readDojoWork($) {
  return readWork($, DOJO_WORK)
}

// The mons that may train, as one that may help at a job may, any kind, but none on show in another
// session, as that session grows it, nor the partner, which spars rather than trains, short of its training's cap, the lowest level first; and the
// trainee now, besides one given: the one picked by hand while it may, else the lowest level one,
// the one picked training again once it may
const ANY_KIND = { can: () => true }
const capOf = (name) => trainingCap(name, levelOf(S.mon))
const atCap = (name) => xpOf(name) >= trainingXpMost(capOf(name))
const mayTrain = () => helpersOf('dojo-trainee', ANY_KIND).filter((name) => name !== S.jobWorkers[jobName('fighting')])
const lowestFirst = (names) => [...names].sort((a, b) => levelOf(a) - levelOf(b) || nameOf(a).localeCompare(nameOf(b)))
export const trainees = () => lowestFirst(mayTrain().filter((name) => !atCap(name)))
export function traineeNow(besides = null) {
  if (!S.dojoWork) return null
  const may = trainees().filter((name) => name !== besides)
  const picked = pickedTrainee()
  return picked && may.includes(picked) ? picked : (may[0] ?? null)
}

// The one sparring as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none in Cozy mode; its trainee with it, one picked by hand held from the
// other jobs as it trains, and the Gyms tab drawn again as either changes or one rests
const roleOf = (role) => ({ job: jobName(role), core: DOJO_JOBS[role], state: S.dojoWork?.roles[role] })
export function settleDojo() {
  const { working, resting } = rolesStanding(DOJO_ROLES, S.dojoWork && dojoOn() ? DOJO_ROLES : [], roleOf)
  // The trainee picked by hand, saved as the last to spar, trains rather than spars, the next partner
  // sparring in its place
  if (working.fighting && !partners().includes(working.fighting)) {
    working.fighting = DOJO_JOBS.fighting.workerOf(S.dojoWork.roles.fighting, partners(), S.nowMs)
    setWorking(jobName('fighting'), working.fighting)
  }
  const trainee = working.fighting ? traineeNow() : null
  // Held as it stands each time, as the one picked by hand may change while the one training doesn't
  setWorking('dojo-trainee', trainee && trainee === pickedTrainee() ? trainee : null)
  if (working.fighting === S.dojoWorking && resting === S.dojoResting && trainee === S.dojoTrainee) return
  S.dojoWorking = working.fighting
  S.dojoResting = resting
  S.dojoTrainee = trainee
  tabChangedAlone(GYMS_PANE_ID)
}

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const DOJO_WORK = { name: 'dojoWork', key: DOJO_WORK_KEY, claimKey: DOJO_WORK_CLAIM_KEY, of: dojoWorkOf, settle: settleDojo }
function changeDojoWork($, change) {
  return changeWork($, DOJO_WORK, change)
}

// A turn's end, its work's time given: the one sparring tiring by it, the next stepping in as it
// does, and the work saved; a rank it reached told in the Journal; and its trainee, never the one
// that sparred, though it tired and rests now, growing by the turn, as far as its cap
export async function dojoTurn($, workMs) {
  if (!(workMs > 0) || !dojoOn() || partners().length === 0 || !(await restoreSettled($))) return
  await readShownLast($)
  const worked = await roleWorked($, DOJO_JOB, { role: 'fighting', amount: workMs })
  if (!worked) return
  if (worked.risen) note($, 'quest', '🥊 ' + t('{name} rises to {rank} at the dojo!', { name: nameOf(worked.name), rank: t(worked.risen.name) }))
  const trainee = traineeNow(worked.name)
  if (!trainee) return
  await trainedXp($, trainee, {
    xp: trainingXp({ state: worked.state, partner: worked.name, level: levelOf(trainee), durationMs: workMs, part: worked.paced / workMs }),
    xpMost: trainingXpMost(capOf(trainee)),
    friendship: dojoKnackOf(worked.name) === 'friendly' ? TRAINING_FRIENDSHIP : 0,
    friendshipMost: friendshipCap(trainee),
  })
}

// A partner evolved spars on as what it became, and a trainee evolved trains on as it
export async function dojoMoved($, from, into) {
  await changeDojoWork($, (work) => {
    const moved = withRole(work, 'fighting', movedOn(DOJO_JOBS.fighting, work.roles.fighting, from, into))
    return work.trainee === from ? { ...(moved ?? work), trainee: into } : moved
  })
}

// The trainee picked by hand, or none for the lowest level first; one that can't train now changes
// nothing, and gives false
export async function pickTrainee($, name) {
  if (!(await restoreSettled($))) return false
  await readDojoWork($)
  if (name !== null && !trainees().includes(name)) return false
  await changeDojoWork($, (work) => ({ ...work, trainee: name }))
  settleDojo()
  return true
}

// The partners as the Gyms tab shows them, as play/jobroles.js has a role's view
export async function dojoRoles($) {
  await readDojoWork($)
  return DOJO_ROLES.map((role) => roleView({ job: jobName(role), core: DOJO_JOBS[role], state: S.dojoWork.roles[role], role, helping: partners(role), working: S.dojoWorking ?? null }))
}

// The partners as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of two
const KNACKS = { intense: '🔥 Intense', friendly: '🤝 Friendly' }
export const DOJO_BOARD = {
  prefix: 'gyms-dojo',
  cores: DOJO_JOBS,
  roles: {
    fighting: {
      icon: '🥊',
      name: 'Training partners',
      does: 'A mon of your Box spars with its trainee by the gym, the trainee growing a little with each of your turns, never as far as evolving.',
      acts: 'Sparring now: {name} {bar}',
      could: 'A Fighting mon in your Box, out of your party, could spar with the mons of your Box: Machop, Mankey, Poliwrath, Hitmonlee, Hitmonchan, or Heracross, and their kin.',
      register: "📒 Sparring partners' register {n}/{all}",
      missing: '{n} more Fighting kinds still to find for the register.',
      missingOne: 'One more Fighting kind still to find for the register.',
      powerMark: '💪',
      staminaMark: '⏱️',
      marks: '💪 strength · ⏱️ stamina · 😴 rest · 🎯 knack',
      sorts: { power: '💪 Strength', stamina: '⏱️ Stamina', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: DOJO_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from the dojo; it spars again once it can.',
    stepsIn: 'A partner steps in with the next turn.',
    resting: '{name} is resting; the trainee rests too meanwhile.',
    awayShort: 'away from the dojo',
    keeps: '{name} keeps to the dojo now, resting as it tires.',
    helps: '{name} spars at the dojo now.',
    cannot: "{mon} can't spar at the dojo now: a Fighting mon in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon dojo <mon> picks one by hand, /pokemon dojo none does without.',
      manual: '✋ Picked by hand; /pokemon dojo auto has them take turns, /pokemon dojo none does without.',
      none: '🚫 No partner: /pokemon dojo auto has them take turns, or /pokemon dojo <mon> picks one.',
    },
  },
}

// The partners' job as play/jobwork.js picks them and presses for them
const DOJO_JOB = { board: DOJO_BOARD, roles: DOJO_ROLES, cores: DOJO_JOBS, jobName, helping: partners, work: DOJO_WORK, pane: GYMS_PANE_ID }

// The trainee in words: none with no partner sparring; the one training now, at its level of its
// cap, or none to train at all; and the one picked by hand standing aside meanwhile, a level short
// of evolving, waiting for your mon on show to reach the level it would grow past, or out of reach
// till it's back
function pickedAside(picked) {
  if (!mayTrain().includes(picked)) return t('{name} trains again once it can.', { name: nameOf(picked) })
  if (levelOf(picked) >= MAX_LEVEL) return t('{name} is at Lv. {level}, so there is no more training for it.', { name: nameOf(picked), level: MAX_LEVEL })
  const needs = levelAt(xpOf(picked) + 1)
  const evolving = trainingCap(picked, MAX_LEVEL)
  if (needs > evolving) return t('{name} has trained as far as it can: Lv. {cap}, a level short of evolving.', { name: nameOf(picked), cap: evolving })
  return t('{name} trains again once your mon on show reaches Lv. {level}.', { name: nameOf(picked), level: needs })
}
export function traineeLine() {
  if (!S.dojoWorking) return '🥋 ' + t('With no partner sparring, no one trains now.')
  const trainee = traineeNow()
  const picked = pickedTrainee()
  const now = trainee ? t('Training now: {name}, Lv. {level} of {cap}', { name: nameOf(trainee), level: levelOf(trainee), cap: capOf(trainee) }) : t('No mon of your Box can train now.')
  return '🥋 ' + now + (picked && picked !== trainee ? ' · ' + pickedAside(picked) : '')
}

// The trainee's frame: who trains, picked by radio buttons, the lowest level first or one by hand
// of the lowest TRAINEES_SHOWN, the one picked among them
const TRAINEES_SHOWN = 8
function traineeFrame(elements) {
  const { Box, Text } = elements
  const picked = pickedTrainee()
  const lowest = trainees().slice(0, TRAINEES_SHOWN)
  const shown = picked && !lowest.includes(picked) ? [...lowest, picked] : lowest
  const picks = [{ key: 'gyms-dojo-trainee:', label: t('🔄 Lowest level first') }, ...shown.map((name) => ({ key: 'gyms-dojo-trainee:' + name, label: nameOf(name) + ' Lv. ' + levelOf(name) }))]
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [Text({ bold: true, children: [t('🥋 Trainee')] }), buttonsClient(elements, 'gyms-dojo-trainee', radioButtons(picks, 'gyms-dojo-trainee:' + (picked ?? ''))), Text({ children: [traineeLine()] })],
  })
}

// The dojo's picture: the gym and its field under the sky of the hour, and the partner sparring with
// its trainee, the round picked by the minute it's drawn in, kept while the same pair spars that minute
function sparringNow() {
  const [partner, trainee] = [S.dojoWorking, S.dojoTrainee]
  if (!partner || !trainee || !S.stats[partner] || !S.stats[trainee]) return null
  const scene = { partner: { name: partner, variant: variantOf(partner) }, trainee: { name: trainee, variant: variantOf(trainee) }, friendly: dojoKnackOf(partner) === 'friendly', seed: Math.floor(S.nowMs / 60000) }
  const key = JSON.stringify(scene)
  if (S.dojoMovingDrawn?.key !== key) S.dojoMovingDrawn = { key, svg: sparringSvg(scene, -((S.nowMs / 1000) % ROUND_S).toFixed(2)) }
  return S.dojoMovingDrawn.svg
}
function dojoPicture(elements, columns) {
  return elements.Box({ alignSelf: 'center', children: [roomLayers(elements, { ...dojoRoom(skyOf(S.nowMs)), moving: sparringNow() }, { alt: t('The dojo by the gym'), columns, size: DOJO_SIZE })] })
}

// The register's fold, kept per role
const dojoFolds = () => Object.fromEntries(DOJO_ROLES.map((role) => [role, roleFold('dojoRegisterOpen', role)]))

// The dojo in the Gyms tab: its picture, and the partners' frame with the trainee's in it once a
// partner could spar
export async function dojoSection(elements, $, columns) {
  if (!dojoOn()) return []
  const [view] = await dojoRoles($)
  const more = view.helpers.length > 0 ? [traineeFrame(elements)] : []
  return [dojoPicture(elements, columns), roleSection(elements, DOJO_BOARD, view, { open: Boolean(S.dojoRegisterOpen.fighting), sort: S.dojoRegisterSort.fighting ?? 'dex', more })]
}
// And in words
export async function dojoText($) {
  if (!dojoOn()) return []
  const [view] = await dojoRoles($)
  return [...roleWords(DOJO_BOARD, view), traineeLine()]
}

// The dojo's presses in the Gyms tab: the partners picked so, one picked, their register folded or
// sorted, or the trainee picked
export const isDojoPress = (key) => isRolePress(DOJO_BOARD, key) || key.startsWith('gyms-dojo-trainee:')
export async function pressDojoTab($, key) {
  if (!dojoOn()) return
  if (key.startsWith('gyms-dojo-trainee:')) {
    await pickTrainee($, key.slice('gyms-dojo-trainee:'.length) || null)
    return tabChangedAlone(GYMS_PANE_ID)
  }
  return pressHelpers($, DOJO_JOB, key, { folds: dojoFolds(), sortKey: 'dojoRegisterSort' })
}

// /pokemon dojo: the partners, how they're picked, one picked by hand, their register, or the trainee
// picked with train <mon>, or train auto for the lowest level first
export async function dojoCommand($, typed) {
  const asked = typed.toLowerCase()
  if (asked === 'train' || asked.startsWith('train ')) {
    const wanted = asked.slice('train'.length).trim()
    if (!wanted) return { text: traineeLine() }
    if (wanted === 'auto') return { text: (await pickTrainee($, null)) ? t('The lowest level mon of your Box trains first now.') : traineeLine() }
    if (!(await pickTrainee($, wanted))) return { text: t("{mon} can't train now: a mon of your Box can, while it's out of your party, off the show, at no other job, not down, and short of its training's cap.", { mon: typed.slice('train'.length).trim() }) }
    return { text: t('{name} trains at the dojo now.', { name: nameOf(wanted) }) }
  }
  const acts = { view: async () => (await dojoRoles($))[0], setMode: (mode) => setHelperMode($, DOJO_JOB, 'fighting', mode), pick: (name) => pickHelper($, DOJO_JOB, 'fighting', name) }
  const reply = await roleCommand(DOJO_BOARD, 'fighting', { asked, typed }, acts)
  return asked ? reply : { text: reply.text + '\n' + traineeLine() }
}
