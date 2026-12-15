// The ice cream stand as the save keeps it: an Ice mon from your Box serving at a cart on the Ranch's
// meadow out of Cozy mode, taking turns, picked by hand, or none, tiring by the work it serves
// through and resting; the Ice Cream it makes now and then going to the Bag, kept apart from it, the
// next pet taking one; the stand's frame as the Ranch's 🍦 opens it over the meadow, and in words,
// as /pokemon icecream tells it.
import { ICE_CREAM_ITEM, ICE_CREAM_MOST, iceCreamOf, ICE_JOBS, ICE_KNACKS, ICE_ROLES, iceWorkOf, SCOOP_MS, scoopsMade, seasonPace } from '../icework.js'
import { t } from '../i18n.js'
import { bagOf, withItem } from '../items.js'
import { nameOf } from '../records.js'
import { RANCH_SPECIES, ranchOpen } from '../ranch.js'
import { S } from '../state.js'
import { isOpen } from '../trainerlevel.js'
import { seasonOf } from '../weather.js'
import { BAG_KEY, ICE_CREAM_CLAIM_KEY, ICE_CREAM_KEY, ICE_WORK_CLAIM_KEY, ICE_WORK_KEY } from '../storekeys.js'
import { bagNow, changeBag, shownBag, takeItem } from './bag.js'
import { roleFold } from './folds.js'
import { helpersOf, movedOn, readShownLast, registerJob, rolesStanding } from './jobs.js'
import { isRolePress, roleCommand, roleSection, roleView, roleWords } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, roleWorked, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { tabChangedAlone } from './panes.js'
import { RANCH_PANE_ID } from './paneids.js'
import { changeApart, restoreSettled } from './saving.js'
import { smallToast } from './toasts.js'

const jobName = (role) => 'icecream-' + role
// The mons that may serve: of its kinds, in your Box, out of your party, and the rest play/jobs.js asks
const servers = (role = 'ice') => helpersOf(jobName(role), ICE_JOBS[role])
for (const role of ICE_ROLES) registerJob(jobName(role), () => S.iceWork?.roles[role])

// Whether the stand serves: once the Ranch and the Bag its Ice Cream goes to are open, and out of
// Cozy mode, which sets it aside
export const iceOn = () => !S.cozy && ranchOpen() && isOpen('bag')

// The stand's work as saved, kept as this session last read it
export async function readIceWork($) {
  return readWork($, ICE_WORK)
}

// The one serving as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none in Cozy mode; whether its cart is up; the Ranch drawn again as
// either changes or one rests
const roleOf = (role) => ({ job: jobName(role), core: ICE_JOBS[role], state: S.iceWork?.roles[role] })
export function settleIce() {
  const { working, resting } = rolesStanding(ICE_ROLES, S.iceWork && iceOn() ? ICE_ROLES : [], roleOf)
  // The cart up on the meadow while a server could serve, but for none picked to
  const state = S.iceWork?.roles.ice
  const cart = Boolean(state && iceOn() && (state.auto || state.helper) && servers().length > 0)
  // Its frame shut as the stand is, so it doesn't open again by itself as the stand comes back
  if (!iceOn()) S.ranchStand = false
  if (working.ice === S.iceWorking && resting === S.iceResting && cart === S.iceCart) return
  S.iceWorking = working.ice
  S.iceResting = resting
  S.iceCart = cart
  tabChangedAlone(RANCH_PANE_ID)
}

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const ICE_WORK = { name: 'iceWork', key: ICE_WORK_KEY, claimKey: ICE_WORK_CLAIM_KEY, of: iceWorkOf, settle: settleIce }
function changeIceWork($, change) {
  return changeWork($, ICE_WORK, change)
}

// The Ice Cream in the Bag as shown, and the room for more
const iceCreamIn = (bag) => bagOf(bag)[ICE_CREAM_ITEM] ?? 0
const roomIn = (bag) => Math.max(0, ICE_CREAM_MOST - iceCreamIn(bag))

// The Ice Cream held, changed as play/saving.js changes a record kept apart
const ICE_CREAM_APART = { key: ICE_CREAM_KEY, claimKey: ICE_CREAM_CLAIM_KEY, of: iceCreamOf }
function changeIceCream($, change) {
  return changeApart($, ICE_CREAM_APART, change)
}

// Ice Cream in the Bag itself, as the stand put it there before it was kept apart, or a backup from
// then brings back, moved apart: taken from the Bag first, put back in it if it could not be moved
export async function iceCreamApart($) {
  if (!(iceCreamIn(await $.store.get(BAG_KEY)) > 0) || !(await restoreSettled($))) return
  let moved = 0
  await changeBag($, (bag) => {
    moved = iceCreamIn(bag)
    return moved > 0 ? withItem(bag, ICE_CREAM_ITEM, -moved) : null
  })
  if (moved > 0 && !(await changeIceCream($, (held) => ({ count: held.count + moved })))) await changeBag($, (bag) => withItem(bag, ICE_CREAM_ITEM, moved))
}

// A turn's end, its work's time given: the one serving tiring by it, the next stepping in as it
// does, the work toward the next Ice Cream grown by the season, and the work saved; then the Ice
// Cream it made put in the Bag, told in the Journal, the stand's first ever with a small toast too;
// and a rank it reached
export async function iceTurn($, workMs) {
  if (!(workMs > 0) || !iceOn() || servers().length === 0 || !(await restoreSettled($))) return
  await readShownLast($)
  const room = roomIn(await shownBag($))
  const season = seasonOf(S.nowMs)
  const more = (work, name, served) => {
    const made = scoopsMade({ progress: work.made.progress, work: served, name, season, room, random: Math.random })
    return { work: { ...work, made: { ...work.made, progress: made.progress, total: work.made.total + made.scoops } }, scoops: made.scoops, first: work.made.total === 0 }
  }
  const worked = await roleWorked($, ICE_JOB, { role: 'ice', amount: workMs, more })
  if (!worked) return
  if (worked.scoops > 0) await scooped($, worked)
  if (worked.risen) note($, 'quest', '🍦 ' + t('{name} rises to {rank} at the ice cream stand!', { name: nameOf(worked.name), rank: t(worked.risen.name) }))
  // Its frame's Ice Cream line drawn again, the meadow perhaps still
  if (S.ranchStand) tabChangedAlone(RANCH_PANE_ID)
}
// None put in a Bag a restore brought back since the work was saved, nor past ICE_CREAM_MOST, as
// another session's may have put one in meanwhile
async function scooped($, { name, scoops: made, first }) {
  const inBag = iceCreamIn(await $.store.get(BAG_KEY))
  // The room taken in the held Ice Cream's own write, so two sessions putting theirs in at once can't overfill it
  let scoops = 0
  await changeIceCream($, (held) => {
    scoops = Math.min(made, Math.max(0, ICE_CREAM_MOST - inBag - held.count))
    return scoops > 0 ? { count: held.count + scoops } : null
  })
  if (scoops <= 0) return
  const words = scoops > 1 ? t('{name} made {n} Ice Creams at the stand', { name: nameOf(name), n: scoops }) : t('{name} made an Ice Cream at the stand', { name: nameOf(name) })
  note($, 'gift', '🍦 ' + words)
  if (first) smallToast($, '🍦 ' + words + '! ' + t('The next time you pet your mon, it gets one.'))
}

// An Ice Cream from the Bag for a pet, out of Cozy mode, which sets the Bag aside: whether one was taken
export async function takeIceCream($) {
  if (S.cozy || !((await bagNow($))[ICE_CREAM_ITEM] > 0)) return false
  return Boolean(await changeIceCream($, (held) => (held.count > 0 ? { count: held.count - 1 } : null))) || takeItem($, ICE_CREAM_ITEM)
}

// A server evolved serves on as what it became
export async function iceMoved($, from, into) {
  await changeIceWork($, (work) => withRole(work, 'ice', movedOn(ICE_JOBS.ice, work.roles.ice, from, into)))
}

// The servers as the stand's frame shows them, as play/jobroles.js has a role's view
export async function iceRoles($) {
  await readIceWork($)
  return iceViews()
}
// As this session last read them, for the Ranch drawn at every step of its mons
const iceViews = () => ICE_ROLES.map((role) => roleView({ job: jobName(role), core: ICE_JOBS[role], state: S.iceWork.roles[role], role, helping: servers(role), working: S.iceWorking ?? null }))

// The servers as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of two
const KNACKS = { brisk: '⚡ Brisk', generous: '🍨 Generous' }
export const ICE_BOARD = {
  prefix: 'ranch-ice',
  cores: ICE_JOBS,
  roles: {
    ice: {
      icon: '🍦',
      name: 'Ice cream stand',
      does: 'A mon of your Box serves at a cart on the meadow and makes an Ice Cream for the Bag now and then, sooner in summer. The next time you pet your mon, it gets one first.',
      acts: 'Serving now: {name} {bar}',
      could: 'An Ice mon in your Box, out of your party, could serve at the stand: Seel, Shellder, Jynx, Lapras, Swinub, Sneasel, Delibird, or Articuno, and their kin.',
      register: "📒 Ice cream servers' register {n}/{all}",
      missing: '{n} more Ice kinds still to find for the register.',
      missingOne: 'One more Ice kind still to find for the register.',
      powerMark: '❄️',
      staminaMark: '🧊',
      marks: '❄️ frost · 🧊 chill · 😴 rest · 🎯 knack',
      sorts: { power: '❄️ Frost', stamina: '🧊 Chill', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: ICE_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from the stand; it serves again once it can.',
    stepsIn: 'A server steps in with the next turn.',
    resting: '{name} is resting; the stand is closed meanwhile.',
    awayShort: 'away from the stand',
    keeps: '{name} keeps to the stand now, resting as it tires.',
    helps: '{name} serves at the stand now.',
    cannot: "{mon} can't serve at the stand now: an Ice mon in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon icecream <mon> picks one by hand, /pokemon icecream none does without.',
      manual: '✋ Picked by hand; /pokemon icecream auto has them take turns, /pokemon icecream none does without.',
      none: '🚫 No server: /pokemon icecream auto has them take turns, or /pokemon icecream <mon> picks one.',
    },
  },
}

// The servers' job as play/jobwork.js picks them and presses for them
const ICE_JOB = { board: ICE_BOARD, roles: ICE_ROLES, cores: ICE_JOBS, jobName, helping: servers, work: ICE_WORK, pane: RANCH_PANE_ID }

// The Ice Cream in words: how far the next one is, how the season paces it, and how many wait in the
// Bag, none made while it holds ICE_CREAM_MOST
const SEASON_WORDS = { summer: 'Summer: they come sooner.', winter: 'Winter: they come later.' }
export function iceCreamLine(bag) {
  const held = iceCreamIn(bag)
  const next = held >= ICE_CREAM_MOST ? t('The Bag holds {n} Ice Creams, so the stand waits till a pet takes one.', { n: held }) : t('Next Ice Cream: {percent}% · {n}/{most} in the Bag', { percent: Math.floor((100 * (S.iceWork?.made.progress ?? 0)) / SCOOP_MS), n: held, most: ICE_CREAM_MOST })
  const season = seasonOf(S.nowMs)
  return '🍦 ' + next + (seasonPace(season) !== 1 ? ' · ' + t(SEASON_WORDS[season]) : '')
}

// The register's fold, kept per role
const iceFolds = () => Object.fromEntries(ICE_ROLES.map((role) => [role, roleFold('iceRegisterOpen', role)]))

// The stand's frame over the Ranch's meadow: its servers, and the Ice Cream line once one could serve
export async function iceSection(elements, $) {
  if (!iceOn() || !S.iceWork) return []
  const [view] = iceViews()
  const more = view.helpers.length > 0 ? [elements.Text({ children: [iceCreamLine(await bagNow($))] })] : []
  return [roleSection(elements, ICE_BOARD, view, { open: Boolean(S.iceRegisterOpen.ice), sort: S.iceRegisterSort.ice ?? 'dex', more })]
}

// The stand's presses in its frame: the servers picked so, one picked, their register folded or sorted
export const isIcePress = (key) => isRolePress(ICE_BOARD, key)
export async function pressIceStand($, key) {
  if (!iceOn()) return
  return pressHelpers($, ICE_JOB, key, { folds: iceFolds(), sortKey: 'iceRegisterSort' })
}

// /pokemon icecream: the servers, how they're picked, one picked by hand, or their register, once
// the Ranch is open; Cozy mode's set aside, and the Bag shut, as play/pokemon.js has it
export async function iceCommand($, typed) {
  if (!iceOn()) return { text: t('🔒 The ice cream stand opens with the Ranch, at {goal} species caught: {n}/{goal} so far.', { goal: RANCH_SPECIES, n: S.caughtCount }) }
  const asked = typed.toLowerCase()
  const acts = { view: async () => (await iceRoles($))[0], setMode: (mode) => setHelperMode($, ICE_JOB, 'ice', mode), pick: (name) => pickHelper($, ICE_JOB, 'ice', name) }
  const reply = await roleCommand(ICE_BOARD, 'ice', { asked, typed }, acts)
  return asked || servers().length === 0 ? reply : { text: reply.text + '\n' + iceCreamLine(await shownBag($)) }
}
