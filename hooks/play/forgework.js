// The helpers at Kurt's forge as the save keeps them: a Steel mon from your Box working the fire in his
// workshop once he gave you his box, out of Cozy mode, taking turns, picked by hand, or none, tiring
// by the work it does through and resting; the second ball of a day it has Kurt make, which
// play/apricorns.js puts among yours; its frame in the Bag's workshop, and in words, as /pokemon forge
// tells it.
import { apricornsOf, nextColor, WORKSHOP_FOLD, workshopShown } from '../apricorns.js'
import { dayKey } from '../dates.js'
import { BALL_MS, FORGE_JOBS, FORGE_KNACKS, FORGE_ROLES, forgeShare, forgeWorked, forgeWorkOf } from '../forgework.js'
import { t } from '../i18n.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { APRICORNS_KEY, FORGE_WORK_CLAIM_KEY, FORGE_WORK_KEY } from '../storekeys.js'
import { roleFold } from './folds.js'
import { helpersOf, movedOn, readShownLast, registerJob, rolesStanding } from './jobs.js'
import { isRolePress, roleCommand, roleSection, roleView } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, roleWorked, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { tabChangedAlone } from './panes.js'
import { BAG_PANE_ID } from './paneids.js'
import { restoreSettled } from './saving.js'

const jobName = (role) => 'forge-' + role
// The mons that may work the fire: of its kinds, in your Box, out of your party, and the rest
// play/jobs.js asks
const smiths = (role = 'steel') => helpersOf(jobName(role), FORGE_JOBS[role])
for (const role of FORGE_ROLES) registerJob(jobName(role), () => S.forgeWork?.roles[role])

// Whether the forge works: once Kurt's workshop shows, out of Cozy mode, which sets it aside
export const forgeOn = () => workshopShown()

// The forge's work as saved, kept as this session last read it
export async function readForgeWork($) {
  return readWork($, FORGE_WORK)
}

// The one at the fire as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none in Cozy mode; the Bag drawn again as either changes or one rests
const roleOf = (role) => ({ job: jobName(role), core: FORGE_JOBS[role], state: S.forgeWork?.roles[role] })
export function settleForge() {
  const { working, resting } = rolesStanding(FORGE_ROLES, S.forgeWork && forgeOn() ? FORGE_ROLES : [], roleOf)
  if (working.steel === S.forgeWorking && resting === S.forgeResting) return
  S.forgeWorking = working.steel
  S.forgeResting = resting
  tabChangedAlone(BAG_PANE_ID)
}

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const FORGE_WORK = { name: 'forgeWork', key: FORGE_WORK_KEY, claimKey: FORGE_WORK_CLAIM_KEY, of: forgeWorkOf, settle: settleForge }

// A turn's end, its work's time given: the one at the fire tiring by it, the next stepping in as it
// does, the work toward the next ball grown, and the work saved; a rank it reached told. The ball due
// as { name, spared, first, before, day }, for play/apricorns.js to make, before the forge's record
// of balls made as it stood and day today, or null. Whether an Apricorn is held is read from the save, as another
// session may have spent the last meanwhile.
export async function forgeTurn($, workMs) {
  if (!(workMs > 0) || !forgeOn() || smiths().length === 0 || !(await restoreSettled($))) return null
  await readShownLast($)
  const day = dayKey(S.nowMs)
  const held = nextColor(apricornsOf(await $.store.get(APRICORNS_KEY))) !== null
  const more = (work, name, paced) => {
    const done = forgeWorked({ progress: work.made.progress, work: paced, name, day, madeDay: work.made.day, held, random: Math.random })
    const made = done.ball ? { ...work.made, progress: done.progress, total: work.made.total + 1, day } : { ...work.made, progress: done.progress }
    return { work: { ...work, made }, ball: done.ball, spared: done.spared, first: done.ball && work.made.total === 0, before: work.made }
  }
  const worked = await roleWorked($, FORGE_JOB, { role: 'steel', amount: workMs, more })
  if (!worked) return null
  if (worked.risen) note($, 'quest', '⚒️ ' + t("{name} rises to {rank} at Kurt's forge!", { name: nameOf(worked.name), rank: t(worked.risen.name) }))
  // The work toward the next drawn again in the Bag's workshop, as it shows its share
  if (S.tabsOpen.includes(WORKSHOP_FOLD)) tabChangedAlone(BAG_PANE_ID)
  return worked.ball ? { name: worked.name, spared: worked.spared, first: worked.first, before: worked.before, day } : null
}
// A ball the forge counted that play/apricorns.js could not make, as no Apricorn was left or its
// record could not be written: its count and day as they stood before, the work kept a moment short
// of the next, so it comes at the next turn it can. Left be once another session counted one since,
// as one made the next day, so a ball it made isn't uncounted.
export async function forgeUndone($, { before, day }) {
  const ours = (made) => made.day === day && made.total === before.total + 1
  await changeWork($, FORGE_WORK, (work) => (ours(work.made) ? { ...work, made: { ...work.made, total: before.total, day: before.day, progress: BALL_MS - 1 } } : null))
}

// A helper evolved works on as what it became
export async function forgeMoved($, from, into) {
  await changeWork($, FORGE_WORK, (work) => withRole(work, 'steel', movedOn(FORGE_JOBS.steel, work.roles.steel, from, into)))
}

// The helpers as the workshop shows them, as play/jobroles.js has a role's view, as this session last
// read them
const forgeViews = () => FORGE_ROLES.map((role) => roleView({ job: jobName(role), core: FORGE_JOBS[role], state: S.forgeWork.roles[role], role, helping: smiths(role), working: S.forgeWorking ?? null }))

// The helpers as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of two
const KNACKS = { quick: '⚡ Quick', thrifty: '🍑 Thrifty' }
export const FORGE_BOARD = {
  prefix: 'kurt-forge',
  cores: FORGE_JOBS,
  roles: {
    steel: {
      icon: '⚒️',
      name: "Kurt's forge",
      does: 'A mon of your Box works the fire, and now and then Kurt makes a second ball in a day.',
      acts: 'At the fire now: {name} {bar}',
      could: 'A Steel mon in your Box, out of your party, could work the fire: Magnemite, Onix, Scyther, Pineco, or Skarmory, and their kin.',
      register: "📒 Forge helpers' register {n}/{all}",
      missing: '{n} more Steel kinds still to find for the register.',
      missingOne: 'One more Steel kind still to find for the register.',
      powerMark: '⚙️',
      staminaMark: '🔥',
      marks: '⚙️ strength · 🔥 stamina · 😴 rest · 🎯 knack',
      sorts: { power: '⚙️ Strength', stamina: '🔥 Stamina', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: FORGE_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from the forge; it works again once it can.',
    stepsIn: 'A helper steps in with the next turn.',
    resting: '{name} is resting; Kurt works alone meanwhile.',
    awayShort: 'away from the forge',
    keeps: '{name} keeps to the forge now, resting as it tires.',
    helps: '{name} works at the forge now.',
    cannot: "{mon} can't work at the forge now: a Steel mon in your Box, or one that evolves into one, can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon forge <mon> picks one by hand, /pokemon forge none does without.',
      manual: '✋ Picked by hand; /pokemon forge auto has them take turns, /pokemon forge none does without.',
      none: '🚫 No helper: /pokemon forge auto has them take turns, or /pokemon forge <mon> picks one.',
    },
  },
}

// The helpers' job as play/jobwork.js picks them and presses for them
const FORGE_JOB = { board: FORGE_BOARD, roles: FORGE_ROLES, cores: FORGE_JOBS, jobName, helping: smiths, work: FORGE_WORK, pane: BAG_PANE_ID }

// The second ball in words: that today's is made, that its work is done and it waits for an Apricorn,
// or how far it is
function forgeLine() {
  const made = S.forgeWork?.made
  if (made?.day === dayKey(S.nowMs)) return '⚒️ ' + t("Today's second ball is made; the next comes another day.")
  if (made?.progress >= BALL_MS - 1 && nextColor(S.apricorns) === null) return '⚒️ ' + t('The second ball waits for an Apricorn to be made of.')
  return '⚒️ ' + t('Second ball: {percent}%', { percent: forgeShare(made) })
}

// The register's fold, kept per role
const forgeFolds = () => Object.fromEntries(FORGE_ROLES.map((role) => [role, roleFold('forgeRegisterOpen', role)]))

// The helpers' frame in the workshop, the second ball's line once one could help
export function forgeSection(elements) {
  if (!forgeOn() || !S.forgeWork) return []
  const [view] = forgeViews()
  const more = view.helpers.length > 0 ? [elements.Text({ children: [forgeLine()] })] : []
  return [roleSection(elements, FORGE_BOARD, view, { open: Boolean(S.forgeRegisterOpen.steel), sort: S.forgeRegisterSort.steel ?? 'dex', more })]
}

// The forge's presses in its frame: the helpers picked so, one picked, their register folded or sorted
export const isForgePress = (key) => isRolePress(FORGE_BOARD, key)
export async function pressForge($, key) {
  if (!forgeOn()) return
  return pressHelpers($, FORGE_JOB, key, { folds: forgeFolds(), sortKey: 'forgeRegisterSort' })
}

// /pokemon forge: the helpers, how they're picked, one picked by hand, or their register, once Kurt
// gave you his box; Cozy mode's set aside, and the Bag shut, as play/pokemon.js has it
export async function forgeCommand($, typed) {
  if (!forgeOn()) return { text: t("🔒 Kurt's forge opens once Kurt in Azalea Town gives you his box for Apricorns.") }
  await readForgeWork($)
  const asked = typed.toLowerCase()
  const acts = { view: async () => forgeViews()[0], setMode: (mode) => setHelperMode($, FORGE_JOB, 'steel', mode), pick: (name) => pickHelper($, FORGE_JOB, 'steel', name) }
  const reply = await roleCommand(FORGE_BOARD, 'steel', { asked, typed }, acts)
  return asked || smiths().length === 0 ? reply : { text: reply.text + '\n' + forgeLine() }
}
