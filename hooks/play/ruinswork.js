// The readers at the Ruins of Alph as the save keeps them: a Psychic mon from your Box reading with
// you while the Ruins are open, taking turns, picked by hand, or none, tiring by the work it reads
// through and resting; a turn's work by it, a letter of Professor Elm's riddle read now and then;
// what the one reading does to his signal, his puzzle, and the sky; and the readers in words, as
// the Ruins' tab and /pokemon reader tell them.
import { t } from '../i18n.js'
import { nameOf } from '../records.js'
import { ruinsOpen } from '../ruins.js'
import { slidesAhead, spelled } from '../alph.js'
import { LETTER_MS, mayReadMore, placesRead, placesToRead, READER_KNACKS, RUINS_JOBS, RUINS_ROLES, ruinsWorkOf, tilesAhead } from '../ruinswork.js'
import { S } from '../state.js'
import { helpersOf, movedOn, readShownLast, registerJob, rolesStanding } from './jobs.js'
import { isRolePress, roleCommand, roleView } from './jobroles.js'
import { changeWork, pickHelper, pressHelpers, readWork, setHelperMode, withRole } from './jobwork.js'
import { note } from './journaling.js'
import { tabChangedAlone } from './panes.js'
import { ruinsFolds } from './ruinsfolds.js'
import { ELM_PANE_ID } from './paneids.js'
import { restoreSettled } from './saving.js'
import { RUINS_WORK_CLAIM_KEY, RUINS_WORK_KEY } from '../storekeys.js'

const jobName = (role) => 'ruins-' + role
// The mons that may read: of its kinds, in your Box, out of your party, and the rest play/jobs.js
// asks
const ruinsReaders = (role = 'psychic') => helpersOf(jobName(role), RUINS_JOBS[role])
for (const role of RUINS_ROLES) registerJob(jobName(role), () => S.ruinsWork?.roles[role])

// Whether the readers read: while the Ruins are open, out of Cozy mode, which sets them aside
export const readersOn = () => ruinsOpen()

// The readers' work as saved, kept as this session last read it
export async function readRuinsWork($) {
  return readWork($, RUINS_WORK)
}

// The one reading as what may help changes, holding it, or one picked by hand while it rests too,
// from the other jobs, and none while the Ruins are shut; the Ruins drawn again as it changes or
// rests
const roleOf = (role) => ({ job: jobName(role), core: RUINS_JOBS[role], state: S.ruinsWork?.roles[role] })
export function settleReaders() {
  const { working, resting } = rolesStanding(RUINS_ROLES, S.ruinsWork && readersOn() ? RUINS_ROLES : [], roleOf)
  if (working.psychic === S.readerWorking && resting === S.readerResting) return
  S.readerWorking = working.psychic
  S.readerResting = resting
  tabChangedAlone(ELM_PANE_ID)
}
// The one reading now, or null
export const readerNow = () => (readersOn() ? S.readerWorking : null)

// The work changed and saved, by one session at a time, as play/jobwork.js has it
const RUINS_WORK = { name: 'ruinsWork', key: RUINS_WORK_KEY, claimKey: RUINS_WORK_CLAIM_KEY, of: ruinsWorkOf, settle: settleReaders }
function changeRuinsWork($, change) {
  return changeWork($, RUINS_WORK, change)
}

// The week's riddle as read on, the reader's work at its pace given: its work kept no further than
// the next letter, which it reads once that's done while it may read one more
function readOn(saved, riddle, did, may) {
  const was = saved?.week === riddle.week ? saved : { week: riddle.week, worked: 0, places: [] }
  const next = (was.places.length + 1) * LETTER_MS
  const worked = Math.min(next, was.worked + did)
  return worked >= next && may(was.places) ? { ...was, worked, places: [...was.places, placesToRead(riddle, was.places, riddle.week)[0]] } : { ...was, worked }
}

// A turn's end, its work's time given, and the riddle waiting this week, { week, letters, caught },
// or null: the one reading at it tiring by it, the next stepping in as it does, a letter of the
// riddle read once it has read far enough, and the work saved; a rank it reached, and a letter it
// read, told in the Journal
export async function readersTurn($, workMs, riddle) {
  if (!(workMs > 0) || !readersOn() || ruinsReaders().length === 0 || !(await restoreSettled($))) return
  await readShownLast($)
  const core = RUINS_JOBS.psychic
  let worked = null
  const saved = await changeRuinsWork($, (work) => {
    // Each try anew, as one lost to another session's write saved none of it
    worked = null
    const state = work.roles.psychic
    const helping = ruinsReaders()
    const name = core.workerOf(state, helping, S.nowMs)
    if (!name) return null
    const done = core.workOn(state, workMs, { helping, now: S.nowMs })
    const read = riddle ? readOn(work.riddle, riddle, done.done - (workMs - done.paced), (places) => mayReadMore(done.state, name, riddle, places)) : work.riddle
    worked = { name, state, letter: Boolean(riddle) && read.places.length > placesOf(riddle.week, work).length }
    return { ...withRole(work, 'psychic', done.state), riddle: read }
  })
  if (!saved || !worked) return
  const rank = core.rankOf(saved.roles.psychic, worked.name)
  if (rank !== core.rankOf(worked.state, worked.name)) note($, 'quest', '🔮 ' + t('{name} rises to {rank} among the readers of the Ruins of Alph!', { name: nameOf(worked.name), rank: t(rank.name) }))
  if (worked.letter) note($, 'quest', '🔮 ' + t("{name} read a letter of Professor Elm's riddle for you.", { name: nameOf(worked.name) }))
}
// The tiles of Professor Elm's puzzle the one reading points at, to slide in turn: the next on a
// shortest way back, two with its knack, none with no reader; the last asked for kept, as the tab
// asks for them each time it draws
let hinted = { key: null, tiles: [] }
export function puzzleHint(tiles) {
  const reader = readerNow()
  const key = reader && tiles.join() + ' ' + tilesAhead(reader)
  if (!key) return []
  if (hinted.key !== key) hinted = { key, tiles: slidesAhead(tiles, tilesAhead(reader)) }
  return hinted.tiles
}

// The places of a week's riddle read so far, in the work as last read
const placesOf = (week, work = S.ruinsWork) => (work?.riddle?.week === week ? work.riddle.places : [])
// How many of a riddle's letters the readers read, in words
export const readLine = (n) => '🔮 ' + t(n > 1 ? 'Your readers at the Ruins read {n} of its letters.' : 'Your readers at the Ruins read one of its letters.', { n })
// The places in a riddle's name of the letters read, as his tab and the terminal show them
export const riddlePlacesRead = (riddle) => placesRead({ letters: [...spelled(riddle.mon).toLowerCase()], caught: S.unown.caught }, placesOf(riddle.week))

// A reader evolved reads on as what it became
export async function readersMoved($, from, into) {
  await changeRuinsWork($, (work) => withRole(work, 'psychic', movedOn(RUINS_JOBS.psychic, work.roles.psychic, from, into)))
}

// The readers as the Ruins' tab shows them, as play/jobroles.js has a role's view
export async function readerRoles($) {
  await readRuinsWork($)
  return RUINS_ROLES.map((role) => roleView({ job: jobName(role), core: RUINS_JOBS[role], state: S.ruinsWork.roles[role], role, helping: ruinsReaders(role), working: S.readerWorking ?? null }))
}

// The readers as play/jobroles.js shows them: their presses, the role's core and words, their own
// words, and the register's sorts, each kind's knack one of four
const KNACKS = { signal: '📻 Signal', riddle: '🔤 Riddle', puzzle: '🧩 Puzzle', sky: '🌌 Sky' }
export const RUINS_BOARD = {
  prefix: 'ruins-reader',
  cores: RUINS_JOBS,
  roles: {
    psychic: {
      icon: '🔮',
      name: 'Reading',
      does: "Professor Elm's signal lasts longer, his riddle's letters in shadow are read now and then, his puzzle's next tile is framed, and the letters spell words in the sky more often.",
      acts: 'Reading the Ruins now: {name} {bar}',
      could: 'A Psychic mon in your Box, out of your party, could read the Ruins with you.',
      register: "📒 Readers' register {n}/{all}",
      missing: '{n} more Psychic kinds still to find for the register.',
      missingOne: 'One more Psychic kind still to find for the register.',
      powerMark: '🔮',
      staminaMark: '🧘',
      marks: '🔮 insight · 🧘 focus · 😴 rest · 🎯 knack',
      sorts: { power: '🔮 Insight', stamina: '🧘 Focus', knack: '🎯 Knack' },
    },
  },
  sorts: ['dex', 'power', 'stamina', 'rest', 'knack', 'rank'],
  knackOrder: READER_KNACKS,
  knackOf: (entry) => t(KNACKS[entry.gifts.knack]),
  words: {
    away: '{name} is away from the Ruins; it reads again once it can.',
    stepsIn: 'A reader steps in with the next turn.',
    resting: '{name} is resting; the Ruins do without meanwhile.',
    awayShort: 'away from the Ruins',
    keeps: '{name} keeps to the Ruins now, resting as it tires.',
    helps: '{name} reads the Ruins with you now.',
    cannot: "{mon} can't read the Ruins now: a Psychic mon in your Box can, while it's out of your party, off the show, at no other job, and not down.",
    modes: {
      auto: '🔄 They take turns by themselves; /pokemon reader <mon> picks one by hand, /pokemon reader none does without.',
      manual: '✋ Picked by hand; /pokemon reader auto has them take turns, /pokemon reader none does without.',
      none: '🚫 No reader: /pokemon reader auto has them take turns, or /pokemon reader <mon> picks one.',
    },
  },
}

// The readers' job as play/jobwork.js picks them and presses for them
const READERS_JOB = { board: RUINS_BOARD, roles: RUINS_ROLES, cores: RUINS_JOBS, jobName, helping: ruinsReaders, work: RUINS_WORK, pane: ELM_PANE_ID }

// The readers' presses in the Ruins' tab: their helpers picked so, one picked, their register
// folded, or sorted
export const isReaderPress = (key) => isRolePress(RUINS_BOARD, key)
export function pressReaderTab($, key) {
  return pressHelpers($, READERS_JOB, key, { folds: ruinsFolds(), sortKey: 'readersRegisterSort' })
}
// /pokemon reader: the readers, how they're picked, one picked by hand, or their register
export async function readerCommand($, typed) {
  if (!readersOn()) return { text: t('The Ruins of Alph open with your first Unown letter caught.') }
  const acts = { view: async () => (await readerRoles($))[0], setMode: (mode) => setHelperMode($, READERS_JOB, 'psychic', mode), pick: (name) => pickHelper($, READERS_JOB, 'psychic', name) }
  return roleCommand(RUINS_BOARD, 'psychic', { asked: typed.toLowerCase(), typed }, acts)
}
